import type { KyokuState } from '../kyoku-state.js';
import type { SeatIndex } from '../seat.js';
import type { TileCode } from '../tiles.js';
import { scoreWin } from './index.js';
import type { Rules, ScoreResult, YakuScoringPolicy } from './types.js';
import { buildWinContext } from './win-context.js';

export function evaluateWin(
  state: KyokuState,
  winner: SeatIndex,
  isTsumo: boolean,
  winningTile: TileCode,
  rules: Rules,
  yakuScoring: YakuScoringPolicy,
): ScoreResult {
  return scoreWin(buildWinContext(state, winner, isTsumo, winningTile, rules, yakuScoring));
}

export function isLegalWin(
  state: KyokuState,
  winner: SeatIndex,
  isTsumo: boolean,
  winningTile: TileCode,
  rules: Rules,
  yakuScoring: YakuScoringPolicy,
): boolean {
  return evaluateWin(state, winner, isTsumo, winningTile, rules, yakuScoring).valid;
}
