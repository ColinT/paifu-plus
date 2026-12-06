import { HandEndKind } from '@paifu/game-protocol';
import type { HandEndSummary } from '../hand-end-summary.js';
import type { KyokuState } from '../kyoku-state.js';
import type { RiichiRuleset } from '../riichi-ruleset.js';
import { agariDeltasWithPolicy, ryuukyokuDeltasWithPolicy } from '../scoring/score.js';
import { evaluateWin } from '../scoring/legal-win.js';
import type { SeatIndex } from '../seat.js';
import type { TileId } from '../tile-definition.js';

export function scoreHandEnd(
  ruleset: RiichiRuleset,
  state: KyokuState,
  winner: SeatIndex,
  kind: HandEndKind.Tsumo,
  winningTile: TileId,
): HandEndSummary;
export function scoreHandEnd(
  ruleset: RiichiRuleset,
  state: KyokuState,
  winner: SeatIndex,
  kind: HandEndKind.Ron,
  loser: SeatIndex,
  winningTile: TileId,
): HandEndSummary;
export function scoreHandEnd(
  ruleset: RiichiRuleset,
  state: KyokuState,
  winner: SeatIndex,
  kind: HandEndKind.Tsumo | HandEndKind.Ron,
  loserOrWinningTile: SeatIndex | TileId,
  winningTile?: TileId,
): HandEndSummary {
  const isTsumo = kind === HandEndKind.Tsumo;
  const resolvedWinningTile = isTsumo ? (loserOrWinningTile as TileId) : (winningTile as TileId);
  const loser = isTsumo ? null : (loserOrWinningTile as SeatIndex);

  const scored = evaluateWin(state, winner, isTsumo, resolvedWinningTile, ruleset);
  if (!scored.valid) {
    throw new Error('scoreHandEnd called without a valid yaku hand');
  }
  const from = isTsumo ? winner : loser!;
  const { deltas } = agariDeltasWithPolicy(ruleset.matchPayments, {
    winner,
    from,
    dealerSeat: state.dealerSeat,
    isTsumo,
    base: scored.base,
    honba: state.honba,
    sticks: state.riichiSticks,
  });
  state.riichiSticks = 0;
  const scoreDeltas = deltas as [number, number, number, number];
  const scoring = {
    han: scored.han,
    fu: scored.fu,
    scoreText: scored.text,
    yaku: scored.yaku,
  };
  if (kind === HandEndKind.Tsumo) {
    return {
      kind: HandEndKind.Tsumo,
      winner,
      winningTile: resolvedWinningTile,
      scoreDeltas,
      ...scoring,
    };
  }
  return {
    kind: HandEndKind.Ron,
    winner,
    loser: loser!,
    winningTile: resolvedWinningTile,
    scoreDeltas,
    ...scoring,
  };
}

export function scoreExhaustiveDrawHandEnd(
  _ruleset: RiichiRuleset,
  _state: KyokuState,
  tenpaiFlags: readonly [boolean, boolean, boolean, boolean],
): HandEndSummary {
  const deltas = ryuukyokuDeltasWithPolicy(_ruleset.matchPayments, tenpaiFlags);
  const tenpaiSeats = ([0, 1, 2, 3] as const).filter((seat) => tenpaiFlags[seat]);
  return {
    kind: HandEndKind.Ryuukyoku,
    scoreDeltas: deltas as [number, number, number, number],
    tenpaiSeats,
  };
}
