# Free deployment

**Fastest path (no card, no backend):** deploy only the frontend (section 3 below). The default `browser` mode runs the model in the visitor's browser, so you can skip section 2 entirely. The first visit downloads about 90 MB of model files, which the browser then caches.

Sections 2 and the Modal file are only for the optional `server` mode. Note: Hugging Face restricted free CPU Docker Spaces in 2026, so use Modal (`modal_app.py`) or another host for the server instead.

Replace `YOUR-USERNAME` everywhere.

## 1. Push to GitHub

```bash
git init -b main
git add . && git commit -m "feat: initial commit"
gh repo create sonora --public --source=. --remote=origin --push
```

## 2. Backend on Hugging Face Spaces

1. Create an account at huggingface.co, then **New Space**: SDK **Docker**, name `sonora-api`, hardware **CPU basic (free)**.
2. Create a **write** token: Settings, Access Tokens.
3. First deploy from your machine:
   ```bash
   git remote add space https://huggingface.co/spaces/YOUR-USERNAME/sonora-api
   git push space $(git subtree split --prefix backend):main --force
   ```
4. In the Space, open Settings, Variables and secrets, and add `ALLOWED_ORIGINS` set to your frontend URL (after step 3).
5. API URL: `https://YOUR-USERNAME-sonora-api.hf.space`.

Free Spaces sleep after inactivity and take 1 to 2 minutes to wake. The UI shows a waking-up message.

### Auto-deploy
Add repo secrets `HF_TOKEN`, and set repo variable `HF_SPACE` to `YOUR-USERNAME/sonora-api`. The workflow `.github/workflows/deploy-backend.yml` pushes on every change under `backend/`.

## 3. Frontend on Cloudflare Pages

Option A (simplest): in the Cloudflare dashboard, Workers & Pages, Create, Pages, connect your repo, then set:
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `out`
- Environment variable: `NEXT_PUBLIC_API_URL` set to your Space URL

Option B (GitHub Actions): add secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, add variable `NEXT_PUBLIC_API_URL`, and use `.github/workflows/deploy-frontend.yml`. Create the Pages project once first: `npx wrangler pages project create sonora`.

Cloudflare Pages' free tier allows commercial use. **Vercel's free Hobby plan does not**, so do not use it for a business.

## 4. Custom domain
Add the domain in Cloudflare Pages, Custom domains. Then update `ALLOWED_ORIGINS` on the backend to include it.
