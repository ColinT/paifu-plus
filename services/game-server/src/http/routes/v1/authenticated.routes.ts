import express, { Router } from 'express';
import type { GameServerContext } from '../../game-server-context.js';
import { requireFirebaseIdToken } from '../../middleware/require-firebase-id-token.js';
import { createPlayerProfileHandler } from './player-profile.route.js';

/**
 * Authenticated REST under `/v1` (match history, rankings, profiles, invites, etc.).
 * Add routes here; they inherit JSON parsing and `requireFirebaseIdToken`.
 */
export function createAuthenticatedV1Router(context: GameServerContext): Router {
  const router = Router();
  router.use(express.json({ limit: '1mb' }));
  router.use(requireFirebaseIdToken);

  router.get('/player-profile', createPlayerProfileHandler(context));

  return router;
}
