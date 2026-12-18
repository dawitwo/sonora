"""Voice-over for video: lay a narration track over a video and return an MP4. CPU only, uses ffmpeg.

Registered from app.py with: register(app, limiter, require_key)
Files live in a temporary folder for the duration of the request and are deleted afterwards.
"""
import math
import os
import subprocess
import tempfile
from pathlib import Path
from typing import Annotated

from fastapi import Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import Response

import usage

MAX_VIDEO_MB = int(os.getenv("VO_MAX_VIDEO_MB", "40"))
MAX_SECONDS = int(os.getenv("VO_MAX_SECONDS", "180"))
VO_RATE_LIMIT = os.getenv("VO_RATE_LIMIT", "4/minute")
VIDEO_EXT = {".mp4", ".mov", ".m4v"}
AUDIO_EXT = {".wav", ".mp3", ".m4a", ".ogg", ".flac", ".webm"}
FFMPEG_TIMEOUT = 150


def _save(upload: UploadFile, dest: Path, limit_mb: int) -> None:
    size = 0
    with dest.open("wb") as f:
        while chunk := upload.file.read(1024 * 1024):
            size += len(chunk)
            if size > limit_mb * 1024 * 1024:
                raise HTTPException(413, f"File is too large. The limit is {limit_mb} MB.")
            f.write(chunk)
    if size == 0:
        raise HTTPException(422, "A file is empty.")


def _probe(path: Path, entries: str, stream: str | None = None) -> str:
    cmd = ["ffprobe", "-v", "error", "-show_entries", entries, "-of", "csv=p=0"]
    if stream:
        cmd += ["-select_streams", stream]
    out = subprocess.run([*cmd, str(path)], check=False, capture_output=True, text=True, timeout=30)
    return out.stdout.strip()


def _run(cmd: list[str]) -> bool:
    try:
        return subprocess.run(cmd, check=False, capture_output=True, timeout=FFMPEG_TIMEOUT).returncode == 0
    except subprocess.TimeoutExpired:
        raise HTTPException(422, "Processing took too long. Try a shorter or smaller video.") from None


def register(app, limiter, require_key) -> None:
    @app.post("/voiceover", dependencies=[Depends(require_key)])
    @limiter.limit(VO_RATE_LIMIT)
    def voiceover(
        request: Request,
        video: Annotated[UploadFile, File()],
        narration: Annotated[UploadFile, File()],
        original_volume: Annotated[float, Form()] = 0.0,
    ):
        usage.ensure_allowed(request, "vo_seconds")  # guests are turned away before any upload is read
        v_ext = Path(video.filename or "").suffix.lower()
        a_ext = Path(narration.filename or "").suffix.lower()
        if v_ext not in VIDEO_EXT:
            raise HTTPException(422, "Use an MP4 or MOV video.")
        if a_ext not in AUDIO_EXT:
            raise HTTPException(422, "Unsupported narration audio type.")
        if not 0.0 <= original_volume <= 1.0:
            raise HTTPException(422, "original_volume must be between 0 and 1.")

        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            vpath, apath, out = tmp_dir / f"in{v_ext}", tmp_dir / f"narration{a_ext}", tmp_dir / "out.mp4"
            _save(video, vpath, MAX_VIDEO_MB)
            _save(narration, apath, 25)

            try:
                duration = float(_probe(vpath, "format=duration"))
            except ValueError:
                raise HTTPException(422, "Could not read this video.") from None
            if duration > MAX_SECONDS:
                raise HTTPException(422, f"Video is {int(duration)} s long. The limit is {MAX_SECONDS} s.")
            usage.consume(request, "vo_seconds", math.ceil(duration))
            if not _probe(apath, "stream=codec_type", "a"):
                raise HTTPException(422, "Could not read the narration audio.")

            has_audio = bool(_probe(vpath, "stream=codec_type", "a"))
            base = ["ffmpeg", "-y", "-v", "error", "-i", str(vpath), "-i", str(apath)]
            if has_audio and original_volume > 0:
                graph = (
                    f"[0:a]volume={original_volume}[bg];"
                    "[bg][1:a]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0[mix]"
                )
                maps = ["-filter_complex", graph, "-map", "0:v:0", "-map", "[mix]"]
            else:
                maps = ["-map", "0:v:0", "-map", "1:a:0"]
            tail = ["-c:a", "aac", "-b:a", "160k", "-t", f"{duration:.3f}", "-movflags", "+faststart", str(out)]

            # Copy the picture untouched when possible (fast); fall back to re-encoding.
            ok = _run([*base, *maps, "-c:v", "copy", *tail])
            if not ok:
                ok = _run([*base, *maps, "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", *tail])
            if not ok or not out.exists():
                raise HTTPException(422, "Could not process this video. Try an MP4 with H.264 video.")
            return Response(out.read_bytes(), media_type="video/mp4",
                            headers={"Content-Disposition": 'attachment; filename="voiceover.mp4"'})
