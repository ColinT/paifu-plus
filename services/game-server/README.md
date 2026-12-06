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

Match orchestration: `src/websocket/` + `src/match/`. Rule presets: `@paifu/rulesets` (`ladderRuleset.matchEngine`). Per-match **source of truth** is `MatchRecord.kyokuLog`; `KyokuState` on snapshots is **ruleset replay** (`matchEngine.project`), not a separate engine-owned blob.

The game-server builds `MatchSnapshot` via `buildMatchSnapshotFromRecord` and serializes it on `match_snapshot`; it does not parse snapshots back. **Legal actions** come from `matchEngine.legalTileActions(record, OriginalSeat)` (wire seats map to compass `OriginalSeat` in core). Clients validate inbound JSON with `parseServerMessage` / `parseMatchSnapshot` at the trust boundary.

### WebSocket authentication (HTTP upgrade)

Connections are **rejected** unless the client presents the same Firebase ID token as REST (`Authorization: Bearer <token>`):

- **Non-browser clients**: send `Authorization` on the WebSocket upgrade request.
- **Browsers** (cannot set upgrade headers from JS): put the token on the URL query  
  `wss://host/?access_token=<Firebase ID token>` (`access_token` is defined in `read-id-token-from-upgrade-request.ts`).

After a successful upgrade, the socket is bound to Firebase `uid` for the lifetime of the connection. **`join_room` does not carry a token.**

### Client → server

| `type`        | Purpose                                                                                                                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ping`        | Keepalive                                                                                                                                                                                                           |
| `join_room`   | `{ roomId, rulesetId }` — seat uses Auth `uid`; display name from Firestore `users/{uid}.displayName` (defaults to `Player` at sign-up)                                                                             |
| `game_action` | `{ roomId, action }` — one player intent; ruleset validates, server **appends** `playerAction` to the log, then applies ruleset **implicit passes** (pass-only claim seats) and **replays** for the new table state |

`rulesetId`: preset id — built-in default is `ladder` (standard riichi options). Player-created presets will use their own ids once persistence exists.

### Server → client

| `type`            | Purpose                                           |
| ----------------- | ------------------------------------------------- |
| `hello`           | Connection greeting                               |
| `pong`            | Ping reply                                        |
| `room_state`      | `{ roomId, revision }` — bump on room changes     |
| `match_snapshot`  | Per-player state + `legalActions`                 |
| `action_rejected` | Illegal move explanation                          |
| `protocol_error`  | Parse / join errors (`code`: `ProtocolErrorCode`) |

`action.kind`: `GameActionKind`. Discard and riichi require `source`: `DiscardSource` (`tsumogiri` = discard the drawn tile, `tedashi` = hand discard). Pond tiles are `{ tile, tsumogiri }`.

When the live wall is empty, `kyoku.phase` becomes `exhaustive_draw`. Each seat must send `declare_tenpai` or `declare_noten` in turn order (`kyoku.declarationSeat`). `snapshot.exhaustiveDrawDeclarationMode` is `automatic` (clients should auto-send via `inferExhaustiveDrawDeclarationKind` in `@paifu/riichi-core`) or `manual` (show declare UI, e.g. all-last dealer agariyame house rules).

When four players join a room, `matchEngine.startMatch` appends a ruleset-generated `deal` event; replay deals hands from the log.

Wins require yaku via ruleset scoring (`AgariComposition` from `winScoring.scoreWin`; settlement uses `OriginalSeat` maps in `@paifu/rulesets`). `match_snapshot.kyoku.handEnd` includes `han`, `fu`, `scoreText`, and `yaku` after a win (ron may include optional `additionalRonWinners` for multi-ron).

## Local dev

```bash
# from repo root
npm run dev:game-server
```

Configuration is loaded via `loadGameServerEnvironment()` in `src/environment/` (reads `services/game-server/.env` through dotenv once). Env var **names** are in `GameServerEnvironmentVariable`; unset fallbacks use `GameServerEnvironmentDefault` (values from `@paifu/local-development`). Application code should not read `process.env` directly.

See `.env.example` for OAuth exchange and Firebase Admin:

- **`FIREBASE_SERVICE_ACCOUNT_PATH`** — local file (`secrets/…`, gitignored).
- **`FIREBASE_SERVICE_ACCOUNT_JSON`** — full JSON string in `.env` or container env (Suga Sensitive). **Do not put keys in the Docker image.**
- **`TWITCH_OAUTH_CLIENT_ID`** / **`TWITCH_OAUTH_CLIENT_SECRET`** — Twitch app credentials for authorization-code exchange.
- **`TWITCH_OAUTH_USER_ALLOWLIST`** — comma-separated Twitch numeric user IDs allowed to sign in (empty = deny all).
- **`OAUTH_REDIRECT_URI_ALLOWLIST`** — comma-separated OAuth callback URLs (e.g. `…/auth/callback/twitch`).
- **`AUTH_EXCHANGE_CORS_ORIGINS`** — comma-separated mahjong-web origins; the game server reflects `Access-Control-Allow-Origin` only when the request `Origin` matches an entry exactly.

If both Firebase path and JSON are set, **JSON wins**. Regenerate `.env.example` with `npm run sync-env-example -w @paifu/game-server`.

## Docker / Suga (production)

**`master`** is the main branch and deployment source of truth (Firebase Hosting for `mahjong-web`, Suga container builds for `@paifu/game-server`).

| Suga build setting | Value                                                             |
| ------------------ | ----------------------------------------------------------------- |
| Branch             | `master`                                                          |
| Root directory     | **empty** / monorepo root (not `services/game-server` or `…/src`) |
| Build context      | `.` (repository root)                                             |
| Dockerfile path    | `services/game-server/Dockerfile`                                 |
| Container port     | `8080` (`PORT` env; must match the exposed port)                  |

See [SUGA.md](./SUGA.md) if the build log shows context `services/game-server/src`.

Set runtime env vars in Suga (see `.env.example`). Use **`FIREBASE_SERVICE_ACCOUNT_JSON`**; leave **`FIREBASE_SERVICE_ACCOUNT_PATH`** unset in containers.

Local image smoke test from the **repo root**:

```bash
docker build -f services/game-server/Dockerfile -t paifu-game-server .
docker run --rm -p 8080:8080 \
  -e PORT=8080 \
  -e FIREBASE_SERVICE_ACCOUNT_JSON="$(cat path/to/service-account.json)" \
  paifu-game-server
# curl http://127.0.0.1:8080/health
```
