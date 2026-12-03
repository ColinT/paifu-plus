# Firebase (mahjong-online)

Firebase project **`red-dragons-riichi-mahjong`** (separate from `paifu-plus` hosting).

Hosting for the player app lives in [`apps/mahjong-web`](../../apps/mahjong-web) (`firebase.json`, `.firebaserc`).

Planned targets:

- **mahjong-web** — player Angular app + PlayCanvas shell
- **mahjong-admin** — support console (later)
- **Firestore** — users, rooms, match records, support audit log

**OAuth token exchange** and future **query/search REST** are **not** on Firebase Cloud Functions. They run on [`@paifu/game-server`](../game-server) (Express `/v1/*` + WebSocket), deployable to Cloud Run or similar. See [game-server/README.md](../game-server/README.md).

PaifuPlus continues to deploy from `apps/paifu-plus` to project `paifu-plus`.
