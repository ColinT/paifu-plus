import type { KyokuState } from '../kyoku-state.js';
import type { SeatIndex } from '../seat.js';
import type { TileCode } from '../tiles.js';
import { scoreWin } from './index.js';
import type { Rules, ScoreResult } from './types.js';
import { buildWinContext } from './win-context.js';

export function evaluateWin(
  state: KyokuState,
  winner: SeatIndex,
  isTsumo: boolean,
  winningTile: TileCode,
  rules: Rules,
): ScoreResult {
  return scoreWin(buildWinContext(state, winner, isTsumo, winningTile, rules));
}

export function isLegalWin(
  state: KyokuState,
  winner: SeatIndex,
  isTsumo: boolean,
  winningTile: TileCode,
  rules: Rules,
): boolean {
  return evaluateWin(state, winner, isTsumo, winningTile, rules).valid;
}
