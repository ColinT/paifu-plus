# Suga: build `@paifu/game-server`

The Depot log must show the git source ending in `:#commit` with **no** subpath (repo root). If you see `:services/game-server/src`, the context is wrong and `COPY package.json` fails.

## Required build settings

| Setting            | Value                                                 |
| ------------------ | ----------------------------------------------------- |
| Branch             | `master`                                              |
| **Root directory** | **empty** (repository root)                           |
| **Build context**  | **`.`** (repository root)                             |
| Dockerfile         | `Dockerfile` **or** `services/game-server/Dockerfile` |

Do **not** set Root directory to `services/game-server` or `services/game-server/src`. The image runs `npm ci` at the monorepo root and needs `package.json`, `packages/`, `services/`, and `apps/`.

## Runtime (Sensitive)

- `FIREBASE_SERVICE_ACCOUNT_JSON` — full key JSON
- `GOOGLE_OAUTH_CLIENT_ID` / `GOOGLE_OAUTH_CLIENT_SECRET`
- `OAUTH_REDIRECT_URI_ALLOWLIST`, `AUTH_EXCHANGE_CORS_ORIGIN`
- `PORT=8080`

See [README.md](./README.md) and `.env.example`.
