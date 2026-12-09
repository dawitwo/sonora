# Contributing

1. Fork and clone the repo, then create a branch: `feat/short-name` or `fix/short-name`.
2. Set up locally using the Quick start in the README.
3. Before opening a PR:
   - `cd backend && ruff check . && pytest`
   - `cd frontend && npm run typecheck && npm run build`
4. Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`).
5. Open a PR describing what changed and why. Link the issue if there is one.

Do not commit secrets, model weights, or generated audio.
