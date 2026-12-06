import { HandEndKind } from '@paifu/game-protocol';
import {
  OriginalSeat,
  agariDeltasWithPolicy,
  latestDealEvent,
  originalSeatToKyokuSeat,
  originalSeatToSeatIndex,
  ryuukyokuDeltasWithPolicy,
  seatIndexToOriginalSeat,
  type AgariComposition,
  type AgariOutcome,
  type KyokuState,
  type MatchRecord,
  type RiichiRuleset,
  type ScoreResult,
  type SeatIndex,
  type TileId,
  type WinsByKyokuSeat,
} from '@paifu/riichi-core';

function deltasToOriginalSeatMap(
  dealerOriginalSeat: OriginalSeat,
  deltas: readonly number[],
): Map<OriginalSeat, number> {
  const out = new Map<OriginalSeat, number>();
  for (let seatIndex = 0; seatIndex < 4; seatIndex += 1) {
    const original = seatIndexToOriginalSeat(seatIndex as SeatIndex, dealerOriginalSeat);
    out.set(original, deltas[seatIndex] ?? 0);
  }
  return out;
}

export function settleSingleAgari(params: {
  readonly record: MatchRecord;
  readonly state: KyokuState;
  readonly ruleset: RiichiRuleset;
  readonly winnerSeatIndex: SeatIndex;
  readonly isTsumo: boolean;
  readonly winningTile: TileId;
  readonly loserSeatIndex: SeatIndex | null;
  readonly composition: AgariComposition;
}): ScoreResult {
  const deal = latestDealEvent(params.record.kyokuLog);
  if (!deal || !params.composition.valid) {
    return {
      valid: false,
      kind: 'agari',
      winsByKyokuSeat: {},
      limitKind: null,
      deltasByOriginalSeat: new Map(),
      scoreText: '',
    };
  }

  const winnerOriginal = seatIndexToOriginalSeat(params.winnerSeatIndex, deal.dealerOriginalSeat);
  const kyokuSeat = originalSeatToKyokuSeat(winnerOriginal, deal.dealerOriginalSeat);
  const losingOriginal =
    params.loserSeatIndex === null
      ? null
      : seatIndexToOriginalSeat(params.loserSeatIndex, deal.dealerOriginalSeat);

  const from = params.isTsumo ? params.winnerSeatIndex : params.loserSeatIndex!;
  const { deltas } = agariDeltasWithPolicy(params.ruleset.matchPayments, {
    winner: params.winnerSeatIndex,
    from,
    dealerSeat: params.state.dealerSeat,
    isTsumo: params.isTsumo,
    base: params.composition.base,
    honba: params.state.honba,
    sticks: params.state.riichiSticks,
  });

  const outcome: AgariOutcome = {
    winnerOriginalSeat: winnerOriginal,
    kyokuSeat,
    isTsumo: params.isTsumo,
    losingOriginalSeat: losingOriginal,
    winningTile: params.winningTile,
    han: params.composition.han,
    fu: params.composition.fu,
    yaku: params.composition.yaku,
    text: params.composition.text,
    base: params.composition.base,
  };

  const winsByKyokuSeat: WinsByKyokuSeat = { [kyokuSeat]: outcome };

  return {
    valid: true,
    kind: 'agari',
    winsByKyokuSeat,
    limitKind: params.composition.limitKind,
    deltasByOriginalSeat: deltasToOriginalSeatMap(deal.dealerOriginalSeat, deltas),
    scoreText: params.composition.text,
  };
}

export function settleExhaustiveDraw(params: {
  readonly record: MatchRecord;
  readonly ruleset: RiichiRuleset;
  readonly tenpaiBySeatIndex: readonly [boolean, boolean, boolean, boolean];
}): ScoreResult {
  const deal = latestDealEvent(params.record.kyokuLog);
  if (!deal) {
    return {
      valid: true,
      kind: 'exhaustiveDraw',
      winsByKyokuSeat: {},
      limitKind: null,
      deltasByOriginalSeat: new Map(),
      scoreText: '',
    };
  }
  const deltas = ryuukyokuDeltasWithPolicy(params.ruleset.matchPayments, params.tenpaiBySeatIndex);
  return {
    valid: true,
    kind: 'exhaustiveDraw',
    winsByKyokuSeat: {},
    limitKind: null,
    deltasByOriginalSeat: deltasToOriginalSeatMap(deal.dealerOriginalSeat, deltas),
    scoreText: '',
  };
}

export function settledScoreFromHandEnd(
  record: MatchRecord,
  state: KyokuState,
  ruleset: RiichiRuleset,
): ScoreResult | null {
  const summary = state.handEnd;
  if (!summary) return null;
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) return null;

  if (summary.kind === HandEndKind.Ryuukyoku) {
    const flags = state.exhaustiveDraw?.declarations ?? [null, null, null, null];
    const tenpai: [boolean, boolean, boolean, boolean] = [
      flags[0] === true,
      flags[1] === true,
      flags[2] === true,
      flags[3] === true,
    ];
    return settleExhaustiveDraw({ record, ruleset, tenpaiBySeatIndex: tenpai });
  }

  if (
    summary.kind === HandEndKind.Ron &&
    summary.additionalRonWinners &&
    summary.additionalRonWinners.length > 0
  ) {
    const winningTile = summary.winningTile;
    const compositions = [
      {
        winnerSeatIndex: summary.winner,
        winningTile,
        composition: ruleset.winScoring.scoreWin({
          state,
          winner: summary.winner,
          isTsumo: false,
          winningTile,
        }),
      },
      ...summary.additionalRonWinners.map((extra) => ({
        winnerSeatIndex: extra.winner,
        winningTile: extra.winningTile,
        composition: ruleset.winScoring.scoreWin({
          state,
          winner: extra.winner,
          isTsumo: false,
          winningTile: extra.winningTile,
        }),
      })),
    ];
    return settleMultiRonAgari({ record, state, ruleset, compositions });
  }

  const isTsumo = summary.kind === HandEndKind.Tsumo;
  const winnerSeat = summary.winner;
  const composition = ruleset.winScoring.scoreWin({
    state,
    winner: winnerSeat,
    isTsumo,
    winningTile: summary.winningTile,
  });
  const loserSeat = summary.kind === HandEndKind.Ron ? summary.loser : null;
  return settleSingleAgari({
    record,
    state,
    ruleset,
    winnerSeatIndex: winnerSeat,
    isTsumo,
    winningTile: summary.winningTile,
    loserSeatIndex: loserSeat,
    composition,
  });
}

/** Multi-ron: discarder pays full raw score to each winner (ladder). */
export function settleMultiRonAgari(params: {
  readonly record: MatchRecord;
  readonly state: KyokuState;
  readonly ruleset: RiichiRuleset;
  readonly compositions: readonly {
    readonly winnerSeatIndex: SeatIndex;
    readonly composition: AgariComposition;
    readonly winningTile: TileId;
  }[];
}): ScoreResult {
  const deal = latestDealEvent(params.record.kyokuLog);
  if (!deal || params.compositions.length === 0) {
    return {
      valid: false,
      kind: 'agari',
      winsByKyokuSeat: {},
      limitKind: null,
      deltasByOriginalSeat: new Map(),
      scoreText: '',
    };
  }

  const discarderSeat = params.state.lastDiscard?.seat ?? 0;
  const combined = new Map<OriginalSeat, number>();
  const winsByKyokuSeat: Partial<Record<import('@paifu/riichi-core').KyokuSeat, AgariOutcome>> = {};
  const texts: string[] = [];

  for (let index = 0; index < params.compositions.length; index += 1) {
    const win = params.compositions[index]!;
    if (!win.composition.valid) continue;
    const sticks = index === 0 ? params.state.riichiSticks : 0;
    const { deltas } = agariDeltasWithPolicy(params.ruleset.matchPayments, {
      winner: win.winnerSeatIndex,
      from: discarderSeat,
      dealerSeat: params.state.dealerSeat,
      isTsumo: false,
      base: win.composition.base,
      honba: params.state.honba,
      sticks,
    });
    for (let seatIndex = 0; seatIndex < 4; seatIndex += 1) {
      const original = seatIndexToOriginalSeat(seatIndex as SeatIndex, deal.dealerOriginalSeat);
      combined.set(original, (combined.get(original) ?? 0) + (deltas[seatIndex] ?? 0));
    }
    const winnerOriginal = seatIndexToOriginalSeat(win.winnerSeatIndex, deal.dealerOriginalSeat);
    const kyokuSeat = originalSeatToKyokuSeat(winnerOriginal, deal.dealerOriginalSeat);
    winsByKyokuSeat[kyokuSeat] = {
      winnerOriginalSeat: winnerOriginal,
      kyokuSeat,
      isTsumo: false,
      losingOriginalSeat: seatIndexToOriginalSeat(discarderSeat, deal.dealerOriginalSeat),
      winningTile: win.winningTile,
      han: win.composition.han,
      fu: win.composition.fu,
      yaku: win.composition.yaku,
      text: win.composition.text,
      base: win.composition.base,
    };
    texts.push(win.composition.text);
  }

  const first = params.compositions[0]!.composition;
  return {
    valid: true,
    kind: 'agari',
    winsByKyokuSeat,
    limitKind: first.limitKind,
    deltasByOriginalSeat: combined,
    scoreText: texts.join(' / '),
  };
}

export function originalSeatForSeatIndex(
  record: MatchRecord,
  seatIndex: SeatIndex,
): OriginalSeat | null {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) return null;
  return seatIndexToOriginalSeat(seatIndex, deal.dealerOriginalSeat);
}

export function seatIndexForOriginalSeat(
  record: MatchRecord,
  seat: OriginalSeat,
): SeatIndex | null {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) return null;
  return originalSeatToSeatIndex(seat, deal.dealerOriginalSeat);
}
