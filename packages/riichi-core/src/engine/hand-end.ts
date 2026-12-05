import { HandEndKind } from '@paifu/game-protocol';
import type { HandEndSummary } from '../actions.js';
import type { KyokuState } from '../kyoku-state.js';
import type { RiichiRuleset } from '../riichi-ruleset.js';
import { agariDeltas, ryuukyokuDeltas } from '../scoring/index.js';
import { evaluateWin } from '../scoring/legal-win.js';
import type { SeatIndex } from '../seat.js';
import type { TileCode } from '../tiles.js';

export function scoreHandEnd(
  ruleset: RiichiRuleset,
  state: KyokuState,
  winner: SeatIndex,
  kind: HandEndKind.Tsumo | HandEndKind.Ron,
  loser: SeatIndex | null,
  winningTile: TileCode,
): HandEndSummary {
  const isTsumo = kind === HandEndKind.Tsumo;
  const scored = evaluateWin(
    state,
    winner,
    isTsumo,
    winningTile,
    ruleset.scoring,
    ruleset.yakuScoring,
  );
  if (!scored.valid) {
    throw new Error('scoreHandEnd called without a valid yaku hand');
  }
  const from = isTsumo ? winner : loser!;
  const { deltas } = agariDeltas({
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
      winningTile,
      scoreDeltas,
      ...scoring,
    };
  }
  return {
    kind: HandEndKind.Ron,
    winner,
    loser: loser!,
    winningTile,
    scoreDeltas,
    ...scoring,
  };
}

export function scoreExhaustiveDrawHandEnd(
  _ruleset: RiichiRuleset,
  _state: KyokuState,
  tenpaiFlags: readonly [boolean, boolean, boolean, boolean],
): HandEndSummary {
  const deltas = ryuukyokuDeltas([...tenpaiFlags]);
  const tenpaiSeats = ([0, 1, 2, 3] as const).filter((seat) => tenpaiFlags[seat]);
  return {
    kind: HandEndKind.Ryuukyoku,
    scoreDeltas: deltas as [number, number, number, number],
    tenpaiSeats,
  };
}
