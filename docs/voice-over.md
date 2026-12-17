# Video voice-over

Upload a video, write a script, generate narration, and export an MP4 with the narration laid over the picture. It needs no GPU: speech comes from the same CPU text-to-speech engine, and the video step is plain ffmpeg.

## How it works
1. The browser generates narration with the normal TTS engine and adds the chosen start delay as silence.
2. The video and narration are sent to `POST /voiceover`.
3. The server keeps the picture as is (fast), lays the narration on the sound track, optionally mixes in the original sound at a lower volume, and returns an MP4. If the video codec cannot be copied, it re-encodes with x264.
4. Files are held in a temporary folder and deleted at the end of the request.

## Endpoint
`POST /voiceover`, `multipart/form-data`:

| Field | Type | Notes |
|---|---|---|
| `video` | file | MP4, MOV or M4V |
| `narration` | file | WAV, MP3, M4A, OGG, FLAC or WEBM, up to 25 MB |
| `original_volume` | number 0 to 1 | `0` replaces the original sound, higher values mix it in |

Returns `video/mp4`. Errors: `413` too large, `422` wrong type, unreadable media, too long, or bad volume, `429` rate limited.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `VO_MAX_VIDEO_MB` | `40` | Largest video |
| `VO_MAX_SECONDS` | `180` | Longest video |
| `VO_RATE_LIMIT` | `4/minute` | Per-IP limit |

Keep `VO_MAX_MB` and `VO_MAX_SECONDS` in `frontend/lib/voiceover.ts` in step with these.

## Needs ffmpeg
Locally install it (`sudo apt install ffmpeg`). `modal_app.py` installs it in the Modal image. GitHub's Ubuntu runners already have it, so CI runs the real tests.

## Limits and ideas
- One narration track per video. A timeline with several clips and per-clip timing is the natural next step.
- Dubbing into another language needs translation and, for good lip timing, heavier models, so it is not included.
