# Commercialization checklist

Not legal advice. Have a lawyer review before launch.

## Licenses
- **Kokoro-82M**: Apache-2.0, commercial use allowed. Keep attribution in your repo and site footer or about page.
- **espeak-ng** (GPL-3.0) is installed as a system package and called by Kokoro's phonemizer. Do not modify and redistribute it inside a closed-source bundle without checking the GPL obligations.
- Check the license of **every** model you add. XTTS-v2 is non-commercial. Chatterbox (MIT) and F5-TTS code (MIT; check the weights license) need a review per version.
- Your own code is MIT in this template. Switch to a proprietary or source-available license if you want to keep the code closed, before accepting outside contributions.

## Hosting terms
- Hugging Face free CPU Spaces are fine for a prototype and demo, but they sleep, are shared, and give no uptime guarantee. Move paying customers to paid hardware.
- Vercel Hobby is non-commercial. Use Cloudflare Pages, or a paid Vercel plan.
- Free-tier terms change. Re-read them before launch.

## What to build before charging
1. **Accounts** (Supabase Auth or Clerk free tiers).
2. **Usage metering**: count characters per user, store in Postgres.
3. **Payments**: Stripe Checkout and webhooks for subscriptions or credit packs. Verify webhooks server-side.
4. **API keys per customer**, validated in the backend (extend `require_key`).
5. **Terms of Service, Privacy Policy, Acceptable Use Policy** published on the site.
6. **Abuse controls**: rate limits, content policy, ability to ban accounts.

## Voice cloning (if you add it)
- Require explicit consent from the voice owner, with a recorded verification phrase.
- Block cloning of public figures without proof of consent.
- Watermark or disclose synthetic audio. Several jurisdictions regulate deepfake audio and biometric data (for example the EU AI Act, GDPR, Illinois BIPA, and various US state laws).
- Delete voice samples on request.

## Costs to expect
CPU is cheap but slow. Real-time voices at scale need GPUs: budget for a paid GPU provider (Modal, RunPod, Fly.io GPU, AWS) and price plans per character with a healthy margin.

## Positioning
You will not beat ElevenLabs on raw quality at the start. Win on a niche: a language they serve poorly, privacy (self-hosted), price, or a workflow (audiobooks, YouTube creators, e-learning, accessibility).
