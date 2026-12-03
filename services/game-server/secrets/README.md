# Local credentials (gitignored)

Place your Firebase Admin SDK key here:

- **File name:** `firebase-service-account.json`
- **Source:** Firebase Console → Project settings → Service accounts → Generate new private key for  
  `firebase-adminsdk-fbsvc@red-dragons-riichi-mahjong.iam.gserviceaccount.com`

Then in `services/game-server/.env`:

```env
FIREBASE_SERVICE_ACCOUNT_PATH=secrets/firebase-service-account.json
```

This directory is not committed. Do not rename the file in git.

**Docker / Suga:** do not copy this file into the image. Set `FIREBASE_SERVICE_ACCOUNT_JSON` in container env (same JSON body).
