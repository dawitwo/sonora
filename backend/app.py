"""Sonora API: text-to-speech over HTTP, powered by Kokoro-82M (Apache-2.0)."""
import io
import os
import re
from functools import lru_cache

import numpy as np
import soundfile as sf
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded

import usage

SAMPLE_RATE = 24000
MAX_CHARS = int(os.getenv("MAX_CHARS", "5000"))
RATE_LIMIT = os.getenv("RATE_LIMIT", "20/minute")
ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",") if o.strip()]
# Optional: comma-separated API keys. If set, every /tts call must send X-API-Key.
API_KEYS = {k.strip() for k in os.getenv("API_KEYS", "").split(",") if k.strip()}

VOICES = [
    {"id": "af_heart", "name": "Heart", "lang": "a", "gender": "female", "accent": "American"},
    {"id": "af_bella", "name": "Bella", "lang": "a", "gender": "female", "accent": "American"},
    {"id": "af_nicole", "name": "Nicole", "lang": "a", "gender": "female", "accent": "American"},
    {"id": "am_adam", "name": "Adam", "lang": "a", "gender": "male", "accent": "American"},
    {"id": "am_michael", "name": "Michael", "lang": "a", "gender": "male", "accent": "American"},
    {"id": "bf_emma", "name": "Emma", "lang": "b", "gender": "female", "accent": "British"},
    {"id": "bm_george", "name": "George", "lang": "b", "gender": "male", "accent": "British"},
]
VOICE_LANG = {v["id"]: v["lang"] for v in VOICES}


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    return fwd.split(",")[0].strip() if fwd else (request.client.host if request.client else "unknown")


limiter = Limiter(key_func=client_ip)
app = FastAPI(title="Sonora API", version="0.1.0")
app.state.limiter = limiter
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.exception_handler(RateLimitExceeded)
async def rate_limited(_: Request, __: RateLimitExceeded):
    return JSONResponse({"detail": "Too many requests. Try again in a minute."}, status_code=429)


def require_key(x_api_key: str | None = Header(default=None)) -> None:
    if API_KEYS and x_api_key not in API_KEYS:
        raise HTTPException(status_code=401, detail="Missing or invalid API key.")


@lru_cache(maxsize=4)
def get_pipeline(lang: str):
    from kokoro import KPipeline  # imported lazily so tests don't need torch

    return KPipeline(lang_code=lang)


class TTSRequest(BaseModel):
    text: str = Field(min_length=1, max_length=MAX_CHARS)
    voice: str = "af_heart"
    speed: float = Field(1.0, ge=0.5, le=2.0)


@app.get("/")
def health():
    return {"status": "ok", "version": app.version}


@app.get("/voices")
def voices():
    return {"voices": VOICES}


@app.get("/usage")
@limiter.limit("60/minute")
def get_usage(request: Request):
    """Plan and today's usage for the caller (guest, free or premium)."""
    return usage.report(request)


@app.post("/tts", dependencies=[Depends(require_key)])
@limiter.limit(RATE_LIMIT)
def tts(request: Request, req: TTSRequest):
    if req.voice not in VOICE_LANG:
        raise HTTPException(status_code=422, detail=f"Unknown voice '{req.voice}'.")
    text = re.sub(r"\s+", " ", req.text).strip()
    usage.consume(request, "tts_chars", len(text))
    pipeline = get_pipeline(VOICE_LANG[req.voice])
    chunks = [a.numpy() for _, _, a in pipeline(text, voice=req.voice, speed=req.speed)]
    if not chunks:
        raise HTTPException(status_code=422, detail="Nothing to synthesize.")
    buf = io.BytesIO()
    sf.write(buf, np.concatenate(chunks), SAMPLE_RATE, format="WAV")
    buf.seek(0)
    return StreamingResponse(buf, media_type="audio/wav")


from stt import register as register_stt

register_stt(app, limiter, require_key)

from voiceover import register as register_voiceover

register_voiceover(app, limiter, require_key)
