# Firebase (mahjong-online)

Firebase project **`red-dragons-riichi-mahjong`** (separate from `paifu-plus` hosting).

Hosting for the player app lives in [`apps/mahjong-web`](../../apps/mahjong-web) (`firebase.json`, `.firebaserc`).

Planned targets:

- **mahjong-web** — player Angular app + PlayCanvas shell
- **mahjong-admin** — support console (callable functions only)
- **Cloud Functions** — `services/firebase/functions` (`exchangeOAuthSignIn` for Google OAuth → custom token; Twitch later)
- **Firestore** — users, rooms, match records, support audit log

PaifuPlus continues to deploy from `apps/paifu-plus` to project `paifu-plus`.
