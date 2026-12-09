import { readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import type { ServiceAccount } from 'firebase-admin/app';
import {
  getFirebaseAuth,
  initializeFirebaseAdmin as initializeOAuthExchangeFirebaseAdmin,
} from '@paifu/oauth-exchange';
import { gameServerRoot } from './environment/game-server-paths.js';

export { getFirebaseAuth };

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
  const serviceAccount = loadServiceAccount(credentials);
  if (!serviceAccount) {
    return false;
  }
  return initializeOAuthExchangeFirebaseAdmin(serviceAccount);
}
