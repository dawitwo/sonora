# Sonora

Open-source text-to-speech web app. Paste a script, pick a voice, download natural-sounding audio.

![License: MIT](https://img.shields.io/badge/license-MIT-green)
![CI](https://github.com/YOUR-USERNAME/sonora/actions/workflows/ci.yml/badge.svg)

> Add a screenshot or demo GIF here: `docs/demo.gif`

## Features

- Text to speech with multiple American and British voices
- Speed control, in-browser playback, WAV download
- Per-IP rate limiting and optional API keys
- Static Next.js frontend, Dockerized FastAPI backend
- Runs entirely on free tiers (see [deployment](docs/deployment.md))

## Architecture

```mermaid
flowchart LR
  A[Next.js static site<br/>Cloudflare Pages] -->|POST /tts| B[FastAPI<br/>Hugging Face Space]
  B --> C[Kokoro-82M]
  C --> B -->|WAV| A
```

See [docs/architecture.md](docs/architecture.md).

## Quick start

Requires Python 3.11+, Node 20+, and `espeak-ng` (`sudo apt install espeak-ng` or `brew install espeak-ng`).

```bash
# 1. Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload            # http://localhost:8000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env.local
npm install && npm run dev          # http://localhost:3000
```

Run tests: `cd backend && pip install -r requirements-dev.txt && pytest`

## API

`POST /tts` with `{"text": "...", "voice": "af_heart", "speed": 1.0}` returns `audio/wav`.
Full reference: [docs/api.md](docs/api.md).

## Deployment

Step-by-step free deployment (Hugging Face + Cloudflare Pages + GitHub Actions): [docs/deployment.md](docs/deployment.md).

## Building a business on this

Read [docs/commercialization.md](docs/commercialization.md) before you charge anyone. It covers licenses, hosting terms, payments, voice-cloning consent, and scaling costs.

## Roadmap

- [x] Text to speech, multiple voices
- [x] Rate limiting, optional API keys
- [ ] Accounts and saved history (Supabase)
- [ ] Payments and usage credits (Stripe)
- [ ] Long-form text with chunked streaming
- [ ] More languages (Kokoro supports several)
- [ ] Speech-to-text (faster-whisper)
- [ ] Voice cloning with consent flow (GPU backend)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

- [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, Apache-2.0
- Built with Next.js, FastAPI, and Hugging Face Spaces

## License

MIT. See [LICENSE](LICENSE). Third-party models keep their own licenses.
