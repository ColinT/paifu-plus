# Handoff: implement `mahjong-web` (Angular + Firebase Hosting)

Copy everything below the line into a new agent session. Replace placeholders before sending.

---

## Your task

Begin implementing the **player-facing mahjong web client** in this monorepo: Angular app **`@paifu/mahjong-web`**, deployed via **Firebase Hosting** on a **new Firebase project** (not `paifu-plus`). This phase is **foundation only**—auth shell, hosting/CI, environments, routing, and a minimal connection to the existing game-server skeleton—not full multiplayer, PlayCanvas, or match logic.

The human will supply:

- **`FIREBASE_PROJECT_ID`**: `________________` ← paste here

Use that ID everywhere below unless they give a different hosting site name.

## Repo & branch

- **Remote**: `https://github.com/ColinT/paifu-plus`
- **Branch**: `monorepo-skeleton` (PR #1 into `master`) — continue on this branch or a child branch; use a **dedicated git worktree** (e.g. `C:/git/paifu-plus-mahjong-web`).
- **Root**: npm workspaces (`apps/*`, `packages/*`, `services/*`).
- **Do not break** `apps/paifu-plus` build/tests or its Firebase project `paifu-plus`.

## What exists today

| Piece                                     | Location                 | State                                                         |
| ----------------------------------------- | ------------------------ | ------------------------------------------------------------- |
| Angular 19 shell                          | `apps/mahjong-web`       | Standalone app, default routes, placeholder home              |
| Admin shell (out of scope unless trivial) | `apps/mahjong-admin`     | Placeholder only                                              |
| Wire types                                | `packages/game-protocol` | `ping` / `pong`, stub `join_room`                             |
| Ruleset stubs                             | `packages/rulesets`      | `riichi-default` metadata only                                |
| Riichi library                            | `packages/riichi-core`   | Empty skeleton; real code still in `apps/paifu-plus/src/core` |
| Game server                               | `services/game-server`   | `GET /health`, WebSocket `hello` + `ping`→`pong`              |
| Firebase placeholder                      | `services/firebase/`     | README + deny-all `firestore.rules`                           |
| PlayCanvas                                | `clients/playcanvas/`    | README only                                                   |

**Architecture (locked for later phases, design against this now):**

- **Authoritative game logic** on `services/game-server` (Cloud Run target), not in the browser.
- **Angular** owns shell: auth, lobby, settings, navigation; **PlayCanvas** embeds later for table rendering.
- **Firebase Auth**: Google first; Twitch via custom token + Cloud Functions (later).
- **Firestore**: profiles/rooms metadata later; game loop not on Firestore alone.

## Phase 1 deliverables (this implementation)

1. **Firebase project wiring for mahjong-web only**
   - Add `apps/mahjong-web/firebase.json` and `.firebaserc` with `default` = `FIREBASE_PROJECT_ID`.
   - Hosting `public` = Angular production output (`dist/mahjong-web/browser` or whatever `angular.json` sets).
   - SPA rewrite: `**` → `/index.html`.
   - Keep PaifuPlus deploy separate (`apps/paifu-plus`, project `paifu-plus`).

2. **Angular Firebase SDK**
   - Add `@angular/fire` (match Angular 19).
   - `environment.ts` / `environment.prod.ts` with `firebase` config from project settings (human may paste config object or you run `firebase apps:sdkconfig` after login).
   - `provideFirebaseApp`, `provideAuth` (and optionally `provideFirestore` stub with no client reads yet).
   - **Do not commit** API keys that are restricted secrets; standard Firebase web config in repo is OK.

3. **Auth UX (minimal)**
   - Route `/login` and guard for future lobby.
   - Google sign-in button → `signInWithPopup` (or redirect if popup blocked).
   - Show signed-in user on home; sign out.
   - No Twitch yet unless trivial extension.

4. **App structure**
   - Routes: `''` (home), `login`, placeholder `lobby` (empty “coming soon” is fine).
   - Shared layout component; no PlayCanvas in this phase.
   - Optional: `HttpClient` or tiny service wrapping WebSocket to local game-server for dev (`ws://localhost:8080`, ping/pong using `@paifu/game-protocol` types)—behind an environment flag.

5. **Monorepo package deps**
   - Add `"@paifu/game-protocol": "*"` to `apps/mahjong-web/package.json` and import types where useful.
   - Do **not** extract `riichi-core` in this phase unless required for a screen.

6. **CI**
   - New workflow (or extend existing) to build `@paifu/mahjong-web` and deploy to `FIREBASE_PROJECT_ID` on merge to `master` (mirror `apps/paifu-plus` pattern with `entryPoint: apps/mahjong-web`).
   - Use a **separate** GitHub secret for the mahjong Firebase service account (e.g. `FIREBASE_SERVICE_ACCOUNT_MAHJONG_WEB`)—document in PR if secret not created yet.

7. **Root scripts**
   - `dev:mahjong-web`: `ng serve` via workspace.
   - Document in root `README.md` briefly.

## Explicit non-goals (Phase 1)

- PlayCanvas table, bots, ranked matchmaking, Firestore game state, admin app features.
- Merging mahjong and paifu-plus into one Firebase project.
- Full test suite / e2e for Angular (unit tests for one auth service optional).

## Commands to verify

```bash
# from repo root
npm install
npm run build -w @paifu/mahjong-web
npm run build -w paifuplus && npm run test -w paifuplus   # must stay green

# game-server (optional manual check)
npm run dev:game-server
curl http://localhost:8080/health
```

## Conventions

- npm workspaces; hoisted `node_modules` at root.
- New branch → dedicated worktree under `C:/git/paifu-plus-<slug>`.
- Commit, push, update PR #1 or open a focused PR; do not force-push `master`.
- Do not run full e2e suites locally; do not start long-running servers unless needed for a quick check.

## Success criteria

- `mahjong-web` builds in CI.
- Firebase Hosting deploys the Angular SPA to **`FIREBASE_PROJECT_ID`**.
- User can sign in with Google and see authenticated home/lobby placeholder.
- README or PR explains required GitHub secrets and local `ng serve` steps.

## Reference

- Monorepo layout: root `README.md`
- Prior architecture discussion: online client = Angular + Firebase backend + PlayCanvas later + `game-server` authority
- Open PR: https://github.com/ColinT/paifu-plus/pull/1
