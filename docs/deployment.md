# Deployment

Replace the placeholders with your own names.

## 1. Backend on Modal

```bash
pip install modal
modal setup
modal deploy modal_app.py
```

The command prints a URL such as `https://YOUR-WORKSPACE--sonora-api-web.modal.run`. Open it in a browser and check for `{"status":"ok"}`. Modal bills per second and scales to zero when idle. Check Modal's pricing page for current free credits and whether they ask for a payment method.

Set `ALLOWED_ORIGINS` in `modal_app.py` to your frontend URL, then deploy again.

## 2. Frontend on Cloudflare

In the Cloudflare dashboard connect this GitHub repository and set:

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Variable `NEXT_PUBLIC_TTS_MODE` | `server` |
| Variable `NEXT_PUBLIC_API_URL` | your Modal URL |

`frontend/wrangler.jsonc` tells Wrangler to serve the static `out` folder. Variables prefixed with `NEXT_PUBLIC_` are baked in at build time, so retrigger the build after changing them.

## 3. Custom domain
Add your domain in Cloudflare under Custom domains, then add it to `ALLOWED_ORIGINS` on the backend. A custom domain also avoids problems that some third-party services have with shared `*.workers.dev` addresses.

## 4. Continuous integration
`.github/workflows/ci.yml` lints and tests the backend and typechecks and builds the frontend on every push and pull request.
