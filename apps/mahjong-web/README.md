# Mahjong web (`@paifu/mahjong-web`)

Player-facing Angular 22 client for **red-dragons-riichi-mahjong**. Phase 1 is the auth shell, Firebase Hosting, and an optional local game-server ping. PlayCanvas, matchmaking, and Twitch are out of scope.

Requires **Node.js ≥ 22.22.3**.

## Local development

From the monorepo root:

```bash
npm install
npm run dev:mahjong-web
```

Then open `http://localhost:4200/`.

Optional WebSocket ping (dev configuration only) talks to `services/game-server`:

```bash
npm run dev:game-server
```

Home → **Ping** sends `PingClientMessage` and expects `HelloServerMessage` / `PongServerMessage` from `@paifu/game-protocol`.

## Firebase

|                |                                                   |
| -------------- | ------------------------------------------------- |
| Project        | `red-dragons-riichi-mahjong` (not `paifu-plus`)   |
| Hosting config | `firebase.json` / `.firebaserc` in this directory |
| Web SDK config | `src/environments/firebase.ts`                    |

Google sign-in uses an **OAuth2 authorization-code** flow through an app-owned callback, then a **Cloud Function** token exchange:

1. Firebase **Web** app config in `src/environments/firebase.ts` (`apiKey`, `appId`, `messagingSenderId`).
2. Google Cloud **OAuth 2.0 Web client** — set the same client ID in `environment.googleOAuthClientId` / `environment.prod.googleOAuthClientId`.
3. **Authorized redirect URIs** on that OAuth client:
   - `http://localhost:4200/auth/callback/google`
   - `https://red-dragons-riichi-mahjong.web.app/auth/callback/google`
   - `https://red-dragons-riichi-mahjong.firebaseapp.com/auth/callback/google`
4. Deploy Cloud Functions (`exchangeOAuthSignIn`) and set params/secrets:
   - `GOOGLE_OAUTH_CLIENT_ID` (same web client ID)
   - `GOOGLE_OAUTH_CLIENT_SECRET` (secret)
   - optional `OAUTH_REDIRECT_URI_ALLOWLIST` (comma-separated; defaults match the URIs above)

External provider subject (`sub`) is mapped to a stable Firebase `uid` in Firestore `authProviderLinks` on first sign-in. If the Firebase session is invalidated, the user must complete OAuth again.

## CI / deploy

On merge to `master`, `.github/workflows/mahjong-web-hosting-merge.yml` builds this workspace and deploys Hosting with `entryPoint: apps/mahjong-web`.

Create GitHub secret **`FIREBASE_SERVICE_ACCOUNT_MAHJONG_WEB`** (Firebase service account JSON for `red-dragons-riichi-mahjong`). Do not reuse `FIREBASE_SERVICE_ACCOUNT_PAIFU_PLUS`.

PaifuPlus keeps deploying from `apps/paifu-plus` to project `paifu-plus`.

```bash
npm run build -w @paifu/mahjong-web
```
