# Speech to text

Upload an audio or video file and get a transcript with timestamps, plus a downloadable `.txt` and `.srt` subtitle file. Powered by [faster-whisper](https://github.com/SYSTRAN/faster-whisper) (MIT) running OpenAI Whisper weights (MIT).

## Endpoint

`POST /transcribe` with `multipart/form-data`:

| Field | Type | Notes |
|---|---|---|
| `file` | file | MP3, WAV, M4A, AAC, OGG, OPUS, FLAC, WEBM, MP4, MOV, MKV |
| `language` | string, optional | Two or three letter code such as `en` or `am`. Omit or send `auto` to detect |

```bash
curl -X POST https://YOUR-API-URL/transcribe \
  -F "file=@meeting.mp3" \
  -F "language=en"
```

Response:

```json
{
  "language": "en",
  "language_probability": 0.98,
  "duration": 42.3,
  "text": "Hello there. General Kenobi.",
  "segments": [{ "start": 0.0, "end": 1.5, "text": "Hello there." }]
}
```

Errors: `401` bad API key, `413` file too large, `422` unsupported type, empty file, bad language code, unreadable audio or audio longer than the limit, `429` rate limited.

## Configuration (backend environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `STT_MODEL` | `base` | Whisper size: `tiny`, `base`, `small`, `medium`. Bigger is more accurate and slower |
| `STT_MAX_UPLOAD_MB` | `25` | Largest accepted file |
| `STT_MAX_SECONDS` | `180` | Longest accepted audio |
| `STT_RATE_LIMIT` | `6/minute` | Per-IP limit |

If you change the two limits, update `STT_MAX_MB` and `STT_MAX_SECONDS` in `frontend/lib/stt.ts` so the page shows the same numbers.

## Notes and limits

- Runs on CPU with int8 quantization. Accuracy and speed depend on the model size. Whisper handles many languages, but quality varies a lot by language, and Amharic is noticeably weaker than English. Always review transcripts before publishing.
- Files are read into memory and are not stored.
- The browser waits for the full response, so very long files are not supported yet. A job queue with progress is on the roadmap.
