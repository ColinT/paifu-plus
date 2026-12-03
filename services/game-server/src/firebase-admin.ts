import { readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import admin from 'firebase-admin';
import { gameServerRoot } from './environment/game-server-paths.js';

let isInitialized = false;

export function initializeFirebaseAdmin(serviceAccountPath: string | null): boolean {
  if (isInitialized || admin.apps.length > 0) {
    isInitialized = true;
    return true;
  }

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
