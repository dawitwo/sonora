<div align="center">

# 🎙️ Sonora

**Turn any text into natural-sounding speech in seconds.**

[**▶ Try the live demo**](https://sonora.dawitwo77.workers.dev) · [Product brief](docs/product.md) · [Architecture](docs/architecture.md) · [API](docs/api.md) · [Roadmap](#roadmap)

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.11-009688?logo=fastapi&logoColor=white)
![Model](https://img.shields.io/badge/voice_model-Kokoro--82M-0e5a58)
![CI](https://github.com/YOUR-USERNAME/sonora/actions/workflows/ci.yml/badge.svg)

<img src="docs/demo.png" alt="Sonora web app: a script box, a list of voices, a speed slider and a Generate audio button" width="880">

</div>

---

## What is Sonora?

Sonora is a web app that reads your text out loud. You paste a script, choose a voice, and a few seconds later you have an audio file you can play, share or download. There is nothing to install and no account is needed to try it.

**How it works for you**

1. **Paste** your text (a narration, a lesson, a product description, a story).
2. **Pick** a voice and a speaking speed.
3. **Generate**, then listen right in the page or download the audio as a WAV file.

## Who is it for?

| If you are… | Sonora helps you… |
|---|---|
| A video or podcast creator | Draft voice-overs and narration without booking a studio |
| A teacher or course author | Turn lesson text into audio for learners |
| Building an accessible product | Offer "listen to this page" for people who prefer or need audio |
| A developer | Add text-to-speech to your own app through a simple HTTP API |
| A small business | Create audio for demos, explainers and phone or kiosk prompts |

## The business idea

**Problem.** Professional voice-over is slow and expensive, and the best AI voice tools are paid subscriptions that many creators, students and small teams cannot justify.

**Approach.** Sonora is built on an open-source voice model and lean, pay-per-use infrastructure. The servers scale down to zero when nobody is using them, so running costs stay close to zero until there are real users. That makes a generous free tier and low prices realistic.

**Planned model** (hypotheses to validate, not yet launched):

- **Free:** limited characters per day, standard voices
- **Creator:** monthly plan with higher limits, saved projects and history
- **API:** pay-as-you-go for developers
- **Team:** shared workspace and usage controls

**Honest status.** Sonora is a working, deployed prototype with no revenue yet. It does not match the top paid voice tools on raw quality today. The plan is to win on price, speed to first result and a focused workflow for a specific niche, then add the pieces a paying customer expects. See the [product brief](docs/product.md) for users, pricing assumptions and the go-to-market plan.

## What works today

- Text to speech with American and British voices, male and female
- Speed control from 0.5× to 2×
- Instant in-browser playback and WAV download
- Session history of everything you generated
- Input validation, per-IP rate limiting and optional API-key protection on the API
- Responsive, accessible interface with light and dark themes

---

## For engineers

### Architecture

```mermaid
flowchart LR
  U[Browser] --> F[Next.js static site<br/>Cloudflare]
  F -->|POST /tts| B[FastAPI service<br/>Modal, scales to zero]
  B --> M[Kokoro-82M<br/>text-to-speech model]
  M --> B -->|audio/wav| F
```

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (static export), React 19, TypeScript |
| Backend | FastAPI, Uvicorn, Pydantic, slowapi (rate limiting) |
| Voice model | Kokoro-82M (Apache-2.0) |
| Hosting | Cloudflare (frontend), Modal (backend) |
| CI/CD | GitHub Actions: lint, tests, typecheck and build on every push |

### Design decisions

- **Static frontend, stateless API.** The site is plain files on a CDN, so it is fast and nearly free to serve. The API holds no state, so it scales horizontally.
- **Scale to zero.** The backend sleeps when idle and wakes on demand. The UI tells the user when the first request is waking the server.
- **Models load lazily and are cached per language** to keep start-up and memory low.
- **Defensive API.** Text length limits, a voice allowlist, speed bounds, a configurable CORS allowlist, per-IP rate limits and optional API keys.
- **Swappable inference.** The frontend talks to a tiny HTTP contract (`/voices`, `/tts`), so the model or host can change without touching the UI. A fully in-browser mode (model runs on the visitor's device) is also built in via `NEXT_PUBLIC_TTS_MODE=browser`.

### Run it locally

Requires Python 3.11+, Node 20+ and `espeak-ng` (`sudo apt install espeak-ng` or `brew install espeak-ng`).

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload              # http://localhost:8000

# Frontend (new terminal)
cd frontend
cp .env.example .env.local            # set NEXT_PUBLIC_TTS_MODE=server
npm install && npm run dev            # http://localhost:3000
```

Run the checks:

```bash
cd backend && pip install -r requirements-dev.txt && ruff check . && pytest
cd frontend && npm run typecheck && npm run build
```

### API in one example

```bash
curl -X POST https://YOUR-API-URL/tts \
  -H "Content-Type: application/json" \
  -d '{"text":"Hello from Sonora","voice":"af_heart","speed":1.0}' \
  --output hello.wav
```

Endpoints: `GET /` (health), `GET /voices`, `POST /tts`. Full reference in [docs/api.md](docs/api.md).

### Project structure

```
sonora/
├── frontend/          Next.js app (UI, API client, optional in-browser engine)
├── backend/           FastAPI service, tests, Dockerfile
├── modal_app.py       Serverless deployment of the backend on Modal
├── docs/              Architecture, API, deployment, product brief
└── .github/           CI and deployment workflows
```

Deployment steps: [docs/deployment.md](docs/deployment.md).

---

## Roadmap

- [x] Text to speech with multiple voices and speed control
- [x] Deployed frontend and serverless backend
- [x] Rate limiting, input validation, CI
- [ ] Accounts and saved history
- [ ] Usage limits per user and payments
- [ ] Long documents with chunked streaming
- [ ] More languages
- [ ] Speech-to-text
- [ ] Voice cloning with verified consent (needs GPU hosting)

## Responsible use

Only generate speech you have the right to publish. Do not use Sonora to impersonate real people or to mislead listeners. Voice cloning is deliberately not included; if it is added, it will require verified consent from the voice owner.

## About the author

Built by **Dawit Workneh**, a developer who designed, built and deployed Sonora end to end: UI, API, model integration, hosting and CI.

[LinkedIn](linkedin.com/in/dawit-workneh-20b7a6269) · [Email](dawitwo77@gmail.com) · [Portfolio](https://sonora.dawitwo77.workers.dev/)

## Credits and license

- Voices are generated by [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, licensed under Apache-2.0.
- Built with Next.js, FastAPI, Modal and Cloudflare.
- The Sonora source code is covered by the terms in the [LICENSE](LICENSE) file. Third-party models keep their own licenses.
