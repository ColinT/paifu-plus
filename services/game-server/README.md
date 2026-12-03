# `@paifu/game-server`

Single Node process for **mahjong-online**: **Express REST** (queries and server-only HTTP) + **WebSocket** (live play) on one `http.Server` (Cloud Run target).

## HTTP layout

| Layer            | Path                                            | Auth                                        |
| ---------------- | ----------------------------------------------- | ------------------------------------------- |
| Health           | `GET /health`                                   | None                                        |
| Public v1        | `POST /v1/exchange-oauth-sign-in` (+ `OPTIONS`) | None (browser OAuth callback)               |
| Authenticated v1 | `GET/POST /v1/...` (match logs, rankings, etc.) | `Authorization: Bearer <Firebase ID token>` |

Implementation lives under `src/http/`:

- `create-http-application.ts` — builds the Express app (add new routers here).
- `middleware/` — shared CORS, JSON body, Firebase ID token verification, error JSON.
- `routes/v1/public.routes.ts` — unauthenticated browser-facing routes.
- `routes/v1/authenticated.routes.ts` — **authenticated REST**; add query/search endpoints here.

Do **not** hang new HTTP handlers off raw `createServer` callbacks. Extend the v1 routers.

## WebSocket

`src/index.ts` attaches `WebSocketServer` to the same HTTP server returned by Express. Real-time match traffic stays on `@paifu/game-protocol` messages, not REST.

## Local dev

```bash
# from repo root
npm run dev:game-server
```

Configuration is loaded via `loadGameServerEnvironment()` in `src/environment/` (reads `services/game-server/.env` through dotenv once). Env var **names** are in `GameServerEnvironmentVariable`; unset fallbacks use `GameServerEnvironmentDefault` (values from `@paifu/local-development`). Application code should not read `process.env` directly.

See `.env.example` for OAuth exchange, `OAUTH_REDIRECT_URI_ALLOWLIST`, and `FIREBASE_SERVICE_ACCOUNT_PATH`. Regenerate it from `@paifu/local-development` with `npm run sync-env-example -w @paifu/game-server`.

## Docker / Suga (production)

**`master`** is the main branch and deployment source of truth (Firebase Hosting for `mahjong-web`, Suga container builds for `@paifu/game-server`).

| Suga build setting | Value                                            |
| ------------------ | ------------------------------------------------ |
| Branch             | `master`                                         |
| Dockerfile path    | `services/game-server/Dockerfile`                |
| Build context      | `.` (repository root)                            |
| Container port     | `8080` (`PORT` env; must match the exposed port) |

Set runtime env vars in Suga (see `.env.example`). Mount a volume for `FIREBASE_SERVICE_ACCOUNT_PATH` or supply credentials another way your host supports.

Local image smoke test from the **repo root**:

```bash
docker build -f services/game-server/Dockerfile -t paifu-game-server .
docker run --rm -p 8080:8080 -e PORT=8080 paifu-game-server
# curl http://127.0.0.1:8080/health
```

Until `monorepo-skeleton` is fully merged into `master`, point Suga at `monorepo-skeleton` or merge first so `master` contains mahjong-web + game-server.
