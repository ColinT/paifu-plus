import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Absolute path to `services/game-server` (package root). */
export const gameServerRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)));
