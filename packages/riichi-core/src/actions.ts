import type { GameActionWire } from '@paifu/game-protocol';

/** Same shape as inbound/outbound `game_action` and snapshot `legalActions` (see `@paifu/game-protocol`). */
export type PlayerAction = GameActionWire;

export type LegalAction = GameActionWire;

export interface ActionResult {
  readonly ok: boolean;
  readonly error?: string;
}

export type { HandEndSummary, HandEndWinScoring, HandEndYakuLine } from './hand-end-summary.js';
export { handEndSummaryToPublic } from './hand-end-summary.js';
