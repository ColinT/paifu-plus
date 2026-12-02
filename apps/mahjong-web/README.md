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

Google sign-in needs:

1. A **Web** app in Firebase project settings (paste `apiKey` / `appId` / `messagingSenderId` into `src/environments/firebase.ts`).
2. Authentication → Sign-in method → **Google** enabled.
3. Authorized domains: `localhost` and the Hosting domain.

## CI / deploy

On merge to `master`, `.github/workflows/mahjong-web-hosting-merge.yml` builds this workspace and deploys Hosting with `entryPoint: apps/mahjong-web`.

Create GitHub secret **`FIREBASE_SERVICE_ACCOUNT_MAHJONG_WEB`** (Firebase service account JSON for `red-dragons-riichi-mahjong`). Do not reuse `FIREBASE_SERVICE_ACCOUNT_PAIFU_PLUS`.

PaifuPlus keeps deploying from `apps/paifu-plus` to project `paifu-plus`.

```bash
npm run build -w @paifu/mahjong-web
```
