# Architecture

```mermaid
flowchart LR
  U[Browser] --> F[Next.js static site]
  F -->|GET /voices, POST /tts| B[FastAPI]
  B --> K[Kokoro-82M pipelines<br/>cached per language]
  K --> B -->|audio/wav| F
```

## Components

| Part | Tech | Notes |
|---|---|---|
| Frontend | Next.js 15 static export, React 19 | Served from a CDN, no server runtime |
| Backend | FastAPI, Uvicorn | Stateless, deployed serverless on Modal (`modal_app.py`) |
| Model | Kokoro-82M | Apache-2.0, runs on CPU |
| Rate limiting | slowapi, per IP | `X-Forwarded-For` aware |

## Request flow
1. The browser loads the static site and calls `GET /voices`.
2. The user submits text; the browser calls `POST /tts` with text, voice and speed.
3. The API validates input, selects a pipeline by voice language, synthesizes chunks, joins them and returns a WAV.
4. The browser plays and offers download from an object URL. Nothing is stored server-side.

## Modes
`NEXT_PUBLIC_TTS_MODE` selects where speech is generated:

- `server`: calls the backend (recommended, works on any device)
- `browser`: runs Kokoro in a Web Worker on the visitor's device. Needs no backend, but is slow or unusable on old hardware.

## Backend configuration

| Env var | Default | Purpose |
|---|---|---|
| `ALLOWED_ORIGINS` | `*` | Comma-separated frontend origins. Restrict this in production. |
| `RATE_LIMIT` | `20/minute` | Per-IP limit on `/tts` |
| `MAX_CHARS` | `5000` | Maximum characters per request |
| `API_KEYS` | empty | If set, `/tts` requires an `X-API-Key` header |

## Scaling path
Serverless CPU today. Next: paid always-warm instance for lower latency, then GPU workers for heavier models, a job queue for long documents, and object storage for saved audio.
