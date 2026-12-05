import type { GameAction } from '@paifu/game-protocol';

/** Same shape as inbound/outbound `game_action` and snapshot `legalActions` (see `@paifu/game-protocol`). */
export type PlayerAction = GameAction;

export type LegalAction = GameAction;

export interface ActionResult {
  readonly ok: boolean;
  readonly error?: string;
}

export type { HandEndSummary, HandEndWinScoring, HandEndYakuLine } from './hand-end-summary.js';
export { handEndSummaryToPublic } from './hand-end-summary.js';
