# API reference

Base URL: `http://localhost:8000` locally, or your Space URL in production.

## GET /
Health check. Returns `{"status": "ok", "version": "0.1.0"}`.

## GET /voices
Returns `{"voices": [{"id", "name", "lang", "gender", "accent"}]}`.

## POST /tts
Body (JSON):

| Field | Type | Default | Notes |
|---|---|---|---|
| `text` | string | required | 1 to `MAX_CHARS` characters |
| `voice` | string | `af_heart` | Must be an `id` from `/voices` |
| `speed` | number | `1.0` | 0.5 to 2.0 |

Headers: `X-API-Key` is required only if the server sets `API_KEYS`.

Response: `audio/wav`, 24 kHz mono.

```bash
curl -X POST http://localhost:8000/tts \
  -H "Content-Type: application/json" \
  -d '{"text":"Hello from Sonora","voice":"af_heart","speed":1.0}' \
  --output out.wav
```

Errors: `401` bad or missing key, `422` invalid input or unknown voice, `429` rate limited.
