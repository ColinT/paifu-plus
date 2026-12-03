# Firebase (mahjong-online)

Firebase project **`red-dragons-riichi-mahjong`** (separate from `paifu-plus` hosting).

Hosting for the player app lives in [`apps/mahjong-web`](../../apps/mahjong-web) (`firebase.json`, `.firebaserc`).

Planned targets:

- **mahjong-web** — player Angular app + PlayCanvas shell
- **mahjong-admin** — support console (later)
- **Firestore** — users, rooms, match records, support audit log

**OAuth token exchange** is **not** on Firebase Cloud Functions. It runs on [`@paifu/game-server`](../game-server) (`POST /v1/exchange-oauth-sign-in`), deployable to Cloud Run or similar.

PaifuPlus continues to deploy from `apps/paifu-plus` to project `paifu-plus`.
