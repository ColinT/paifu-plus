import { readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import admin from 'firebase-admin';

const gameServerRoot = resolve(fileURLToPath(new URL('..', import.meta.url)), '..');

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

  const resolvedPath = isAbsolute(serviceAccountPath)
    ? serviceAccountPath
    : resolve(gameServerRoot, serviceAccountPath);
  const serviceAccount = JSON.parse(readFileSync(resolvedPath, 'utf8')) as admin.ServiceAccount;
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  isInitialized = true;
  return true;
}

export function getFirebaseAuth(): admin.auth.Auth | null {
  if (admin.apps.length === 0) {
    return null;
  }
  return admin.auth();
}
