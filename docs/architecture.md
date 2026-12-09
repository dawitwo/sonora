# Architecture

| Part | Tech | Notes |
|---|---|---|
| Frontend | Next.js 15 (static export), React 19 | No server runtime needed, deploys to any CDN |
| Backend | FastAPI, Uvicorn, Docker | Stateless; loads Kokoro lazily per language |
| Model | Kokoro-82M | Apache-2.0, runs on CPU |
| Rate limiting | slowapi, per IP (`X-Forwarded-For` aware) | Configure with `RATE_LIMIT` |

## Request flow

1. Browser loads the static site and calls `GET /voices`.
2. User submits text; browser calls `POST /tts`.
3. Backend validates input, picks a pipeline by voice language, synthesizes chunks, concatenates, returns WAV.
4. Browser plays and offers download using an object URL. Nothing is stored server-side.

## Backend configuration

| Env var | Default | Purpose |
|---|---|---|
| `ALLOWED_ORIGINS` | `*` | Comma-separated frontend origins. Set this in production. |
| `RATE_LIMIT` | `20/minute` | Per-IP limit on `/tts` |
| `MAX_CHARS` | `5000` | Max characters per request |
| `API_KEYS` | empty | If set, `/tts` requires an `X-API-Key` header |

## Scaling path

Free CPU instance, then paid CPU or GPU container (Modal, RunPod, Fly.io GPU), then a queue (Redis or SQS) with workers, with audio saved to object storage (Cloudflare R2) and returned by URL.
