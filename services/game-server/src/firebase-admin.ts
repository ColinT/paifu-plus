import { readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { gameServerRoot } from './environment/game-server-paths.js';

let isInitialized = false;

export interface FirebaseAdminCredentials {
  serviceAccountJson: string | null;
  serviceAccountPath: string | null;
}

function loadServiceAccount(credentials: FirebaseAdminCredentials): ServiceAccount | null {
  const inlineJson = credentials.serviceAccountJson?.trim();
  if (inlineJson) {
    return JSON.parse(inlineJson) as ServiceAccount;
  }

  const serviceAccountPath = credentials.serviceAccountPath?.trim();
  if (!serviceAccountPath) {
    return null;
  }

  const resolvedPath = isAbsolute(serviceAccountPath)
    ? serviceAccountPath
    : resolve(gameServerRoot, serviceAccountPath);
  return JSON.parse(readFileSync(resolvedPath, 'utf8')) as ServiceAccount;
}

export function initializeFirebaseAdmin(credentials: FirebaseAdminCredentials): boolean {
  if (isInitialized || getApps().length > 0) {
    isInitialized = true;
    return true;
  }

  const serviceAccount = loadServiceAccount(credentials);
  if (!serviceAccount) {
    return false;
  }

  initializeApp({ credential: cert(serviceAccount) });
  isInitialized = true;
  return true;
}

export function getFirebaseAuth(): Auth | null {
  if (getApps().length === 0) {
    return null;
  }
  return getAuth();
}
