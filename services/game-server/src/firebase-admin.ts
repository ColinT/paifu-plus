import { readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import admin from 'firebase-admin';
import { gameServerRoot } from './environment/game-server-paths.js';

let isInitialized = false;

export interface FirebaseAdminCredentials {
  serviceAccountJson: string | null;
  serviceAccountPath: string | null;
}

function loadServiceAccount(credentials: FirebaseAdminCredentials): admin.ServiceAccount | null {
  const inlineJson = credentials.serviceAccountJson?.trim();
  if (inlineJson) {
    return JSON.parse(inlineJson) as admin.ServiceAccount;
  }

  const serviceAccountPath = credentials.serviceAccountPath?.trim();
  if (!serviceAccountPath) {
    return null;
  }

  const resolvedPath = isAbsolute(serviceAccountPath)
    ? serviceAccountPath
    : resolve(gameServerRoot, serviceAccountPath);
  return JSON.parse(readFileSync(resolvedPath, 'utf8')) as admin.ServiceAccount;
}

export function initializeFirebaseAdmin(credentials: FirebaseAdminCredentials): boolean {
  if (isInitialized || admin.apps.length > 0) {
    isInitialized = true;
    return true;
  }

  const serviceAccount = loadServiceAccount(credentials);
  if (!serviceAccount) {
    return false;
  }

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
