"""Speech-to-text endpoint powered by faster-whisper (MIT) running OpenAI Whisper weights (MIT).

Registered from app.py with: register(app, limiter, require_key)
Files are processed in memory and are not kept after the response is sent.
"""
import io
import math
import os
import re
from functools import lru_cache
from pathlib import Path
from typing import Annotated

from fastapi import Depends, File, Form, HTTPException, Request, UploadFile

import usage

STT_MODEL = os.getenv("STT_MODEL", "base")              # tiny | base | small | medium ...
MAX_UPLOAD_MB = int(os.getenv("STT_MAX_UPLOAD_MB", "25"))
MAX_SECONDS = int(os.getenv("STT_MAX_SECONDS", "180"))  # longest audio accepted
STT_RATE_LIMIT = os.getenv("STT_RATE_LIMIT", "6/minute")
ALLOWED_EXT = {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".oga", ".opus", ".flac", ".webm", ".mp4", ".mov", ".mkv"}


@lru_cache(maxsize=1)
def get_model():
    from faster_whisper import WhisperModel  # lazy: keeps tests and cold starts light

    return WhisperModel(STT_MODEL, device="cpu", compute_type="int8")


def register(app, limiter, require_key) -> None:
    @app.post("/transcribe", dependencies=[Depends(require_key)])
    @limiter.limit(STT_RATE_LIMIT)
    def transcribe(
        request: Request,
        file: Annotated[UploadFile, File()],
        language: Annotated[str | None, Form()] = None,
    ):
        ext = Path(file.filename or "").suffix.lower()
        if ext not in ALLOWED_EXT:
            raise HTTPException(422, f"Unsupported file type '{ext or 'unknown'}'. Use MP3, WAV, M4A, OGG, FLAC, WEBM or MP4.")

        lang = (language or "").strip().lower()
        if lang in ("", "auto"):
            lang = None
        elif not re.fullmatch(r"[a-z]{2,3}", lang):
            raise HTTPException(422, "Invalid language code.")

        limit = MAX_UPLOAD_MB * 1024 * 1024
        buf, size = io.BytesIO(), 0
        while chunk := file.file.read(1024 * 1024):
            size += len(chunk)
            if size > limit:
                raise HTTPException(413, f"File is too large. The limit is {MAX_UPLOAD_MB} MB.")
            buf.write(chunk)
        if size == 0:
            raise HTTPException(422, "The file is empty.")
        buf.seek(0)

        try:
            segments, info = get_model().transcribe(buf, language=lang, vad_filter=True, beam_size=1)
            if info.duration > MAX_SECONDS:
                raise HTTPException(422, f"Audio is {int(info.duration)} s long. The limit is {MAX_SECONDS} s.")
            usage.consume(request, "stt_seconds", math.ceil(info.duration))
            out = [
                {"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()}
                for s in segments
                if s.text.strip()
            ]
        except HTTPException:
            raise
        except ValueError as e:  # e.g. unsupported language code
            raise HTTPException(422, str(e)) from e
        except Exception as e:
            raise HTTPException(422, "Could not read this audio file.") from e

        return {
            "language": info.language,
            "language_probability": round(float(info.language_probability), 3),
            "duration": round(float(info.duration), 2),
            "text": " ".join(s["text"] for s in out),
            "segments": out,
        }
