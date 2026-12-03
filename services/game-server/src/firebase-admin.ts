import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

let isInitialized = false;

export function initializeFirebaseAdminFromEnvironment(): boolean {
  if (isInitialized || admin.apps.length > 0) {
    isInitialized = true;
    return true;
  }

  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();
  if (!serviceAccountPath) {
    return false;
  }

  const serviceAccount = JSON.parse(
    readFileSync(serviceAccountPath, 'utf8'),
  ) as admin.ServiceAccount;
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  isInitialized = true;
  return true;
}
