# Local auth exchange (`@paifu/auth-exchange`)

Runs the same OAuth → Firebase custom token logic as Cloud Functions **`exchangeOAuthSignIn`**, without a Firebase **Blaze** plan. Use this for local `ng serve` development.

## Setup

```bash
cd services/auth-exchange
cp .env.example .env
# Edit .env — set FIREBASE_SERVICE_ACCOUNT_PATH and Google OAuth client credentials.
```

From the monorepo root:

```bash
npm install
npm run build:oauth-exchange
npm run dev:auth-exchange
```

In `apps/mahjong-web` dev environment, `authExchangeBaseUrl` defaults to `http://127.0.0.1:8791` so the Angular app POSTs here instead of calling Cloud Functions.

## Production

Deploy Cloud Functions when the project has billing, or run this service on Cloud Run with secrets — same `@paifu/oauth-exchange` package.

**Do not** expose this HTTP endpoint on the public internet without authentication in production unless it is behind your own network controls; the callable Cloud Function is preferred for hosted apps.
