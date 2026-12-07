import express, { Router } from 'express';
import { requireFirebaseIdToken } from '../../middleware/require-firebase-id-token.js';
import { createUserRecordHandler } from './user-record.route.js';

/**
 * Authenticated REST under `/v1` (match history, rankings, profiles, invites, etc.).
 * Add routes here; they inherit JSON parsing and `requireFirebaseIdToken`.
 */
export function createAuthenticatedV1Router(): Router {
  const router = Router();
  router.use(express.json({ limit: '1mb' }));
  router.use(requireFirebaseIdToken);

  router.get('/user-record', createUserRecordHandler());

  return router;
}
