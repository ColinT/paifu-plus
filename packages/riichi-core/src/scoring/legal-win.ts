import type { KyokuState } from '../kyoku-state.js';
import type { RiichiRuleset } from '../riichi-ruleset.js';
import type { SeatIndex } from '../seat.js';
import type { TileId } from '../tile-definition.js';
import { scoreWin } from './index.js';
import type { ScoreResult } from './types.js';
import { buildWinContext } from './win-context.js';

export function evaluateWin(
  state: KyokuState,
  winner: SeatIndex,
  isTsumo: boolean,
  winningTile: TileId,
  ruleset: RiichiRuleset,
): ScoreResult {
  return scoreWin(buildWinContext(state, winner, isTsumo, winningTile, ruleset));
}

export function isLegalWin(
  state: KyokuState,
  winner: SeatIndex,
  isTsumo: boolean,
  winningTile: TileId,
  ruleset: RiichiRuleset,
): boolean {
  return evaluateWin(state, winner, isTsumo, winningTile, ruleset).valid;
}
