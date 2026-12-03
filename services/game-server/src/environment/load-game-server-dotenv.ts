import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { gameServerRoot } from './game-server-paths.js';

let isLoaded = false;

/** Loads `services/game-server/.env` once (no-op if the file is missing). */
export function loadGameServerDotenv(): void {
  if (isLoaded) {
    return;
  }
  const envFilePath = resolve(gameServerRoot, '.env');
  if (existsSync(envFilePath)) {
    config({ path: envFilePath });
  }
  isLoaded = true;
}
