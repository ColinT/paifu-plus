# Mahjong web (`@paifu/mahjong-web`)

Player-facing Angular 22 client for **red-dragons-riichi-mahjong**. Phase 1 is the auth shell (Twitch OAuth), Firebase Hosting, and an optional local game-server ping. PlayCanvas and matchmaking are out of scope.

Requires **Node.js ≥ 22.22.3**.

## Local development

From the monorepo root:

```bash
npm install
cp services/game-server/.env.example services/game-server/.env   # OAuth + Firebase Admin
npm run dev:game-server
npm run dev:mahjong-web
```

Then open `http://localhost:4200/`.

### Styles (Tailwind v4 + PostCSS)

Global tokens live in `src/theme.css`; Angular loads PostCSS from **`apps/mahjong-web/.postcssrc.json`** only (`postcss.config.mjs` is ignored by `@angular/build`).

- **After pulling** changes to `.postcssrc.json` / `theme.css` setup, **stop and restart** `dev:mahjong-web` once (PostCSS is initialized at process start).
- Edits to `theme.css` or component SCSS then rebuild on their own with `ng serve` or `npm run watch`.
- If tokens still look missing: hard-refresh the browser (Ctrl+Shift+R), or delete `apps/mahjong-web/.angular/cache` and restart.
- Sanity check in DevTools: `:root` should define `--color-background: #f6f4ef`.

Optional WebSocket ping (dev configuration only) talks to `services/game-server`:

Home → **Ping** sends `PingClientMessage` and expects `HelloServerMessage` / `PongServerMessage` from `@paifu/game-protocol`.

## Firebase

|                |                                                   |
| -------------- | ------------------------------------------------- |
| Project        | `red-dragons-riichi-mahjong` (not `paifu-plus`)   |
| Hosting config | `firebase.json` / `.firebaserc` in this directory |
| Web SDK config | `src/environments/firebase.ts`                    |

Twitch sign-in uses an **OAuth2 authorization-code** flow through an app-owned callback, then **`@paifu/game-server`** token exchange (allowlisted Twitch user IDs only):

1. Firebase **Web** app config in `src/environments/firebase.ts` (`apiKey`, `appId`, `messagingSenderId`).
2. [Twitch Developer Console](https://dev.twitch.tv/console/apps) application — set the client ID in `environment.twitchOAuthClientId` / `environment.prod.ts`.
3. **OAuth redirect URLs** on that Twitch app (production must be HTTPS; Twitch allows `http://localhost` for local dev):

- `http://localhost:4200/auth/callback/twitch`
- `https://red-dragons-riichi-mahjong.web.app/auth/callback/twitch`
- `https://red-dragons-riichi-mahjong.firebaseapp.com/auth/callback/twitch`

4. **Game server** (`services/game-server/.env`): `FIREBASE_SERVICE_ACCOUNT_PATH`, `TWITCH_OAUTH_CLIENT_ID`, `TWITCH_OAUTH_CLIENT_SECRET`, `TWITCH_OAUTH_USER_ALLOWLIST` (comma-separated numeric Twitch user IDs), `OAUTH_REDIRECT_URI_ALLOWLIST`, `AUTH_EXCHANGE_CORS_ORIGINS` (comma-separated mahjong-web origins, e.g. localhost plus both Firebase Hosting URLs).
5. Angular **`authExchangeBaseUrl`**: `http://127.0.0.1:8080` in dev; production HTTPS game-server URL in `environment.prod.ts`.

Google sign-in is disabled in the UI; the game server rejects `provider: google` with a not-available response.

External provider subject (`sub`) is mapped to a stable Firebase `uid` in Firestore `authProviderLinks` on first sign-in. A **`publicPlayerId`** (UUID) is created in `users/{uid}` for friend requests, invites, and public search—REST APIs should expose that id, not the Auth `uid`.

## CI / deploy

Pull requests run **build + unit tests only** (no Firebase Hosting preview). Ephemeral preview URLs are not listed as **Google OAuth redirect URIs**, so sign-in cannot work on PR previews anyway.

On merge to `master`, hosting deploys from this app via GitHub Actions. **Game-server** (OAuth + WebSocket) is deployed separately (e.g. Suga). Create GitHub secret **`FIREBASE_SERVICE_ACCOUNT_MAHJONG_WEB`** for merge-to-`master` Hosting deploy.

```bash
npm run build -w @paifu/mahjong-web
```
