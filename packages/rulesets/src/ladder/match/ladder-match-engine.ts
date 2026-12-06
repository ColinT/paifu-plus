import { GameActionKind, HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  OriginalSeat,
  advanceDrawPhase,
  applyPlayerAction,
  defaultChiitoitsuMode,
  gameActionFromWire,
  gameActionToWire,
  getLegalTileActions,
  latestDealEvent,
  originalSeatToSeatIndex,
  seatIndexToOriginalSeat,
  sortHand,
  tileGameActionsEqual,
  type DealKyokuEvent,
  type EndKyokuResult,
  type KyokuEvent,
  type KyokuState,
  type MatchContext,
  type MatchEnginePolicy,
  type MatchRecord,
  type PlayerState,
  type RiichiRuleset,
  type SeatIndex,
  type StartMatchParams,
  type StartMatchResult,
  type TileGameAction,
} from '@paifu/riichi-core';
import { isRonFuriten } from './ladder-furiten.js';
import { settledScoreFromHandEnd } from './ladder-hand-settlement.js';
import { dealerOriginalSeatForRound, generateStandardDeal } from './ladder-wall.js';

function applySettledDeltas(
  scores: Map<OriginalSeat, number>,
  deltas: ReadonlyMap<OriginalSeat, number>,
): void {
  for (const [seat, delta] of deltas) {
    scores.set(seat, (scores.get(seat) ?? 0) + delta);
  }
}

function makePlayer(
  seat: SeatIndex,
  original: OriginalSeat,
  score: number,
  concealed: readonly import('@paifu/riichi-core').TileId[],
): PlayerState {
  return {
    seat,
    playerId: original,
    displayName: original,
    score,
    concealed: [...concealed],
    melds: [],
    discards: [],
    lastDrawnTile: null,
    riichi: false,
    openRiichi: false,
    riichiDeclaredThisTurn: false,
    ippatsu: false,
    menzen: true,
  };
}

function kyokuStateFromDeal(
  deal: DealKyokuEvent,
  record: MatchRecord,
  ruleset: RiichiRuleset,
): KyokuState {
  const catalog = record.tileCatalog;
  const dealerSeat = 0 as SeatIndex;
  const players: KyokuState['players'] = [
    makePlayer(0, seatIndexToOriginalSeat(0, deal.dealerOriginalSeat), 0, []),
    makePlayer(1, seatIndexToOriginalSeat(1, deal.dealerOriginalSeat), 0, []),
    makePlayer(2, seatIndexToOriginalSeat(2, deal.dealerOriginalSeat), 0, []),
    makePlayer(3, seatIndexToOriginalSeat(3, deal.dealerOriginalSeat), 0, []),
  ];

  for (let seatIndex = 0; seatIndex < 4; seatIndex += 1) {
    const original = seatIndexToOriginalSeat(seatIndex as SeatIndex, deal.dealerOriginalSeat);
    const concealed = deal.concealed[original] ?? [];
    players[seatIndex as SeatIndex] = makePlayer(
      seatIndex as SeatIndex,
      original,
      record.match.scores.get(original) ?? ruleset.startingScore,
      sortHand(catalog, [...concealed]),
    );
  }

  const dealerHand = players[dealerSeat].concealed;

  return {
    tileCatalog: catalog,
    chiitoitsuMode: ruleset.chiitoitsuMode ?? defaultChiitoitsuMode(),
    round: deal.roundIndex,
    honba: deal.honba,
    riichiSticks: deal.riichiSticks,
    dealerSeat,
    players,
    wall: [...deal.wall],
    deadWall: [...deal.deadWall],
    doraIndicators: [...deal.doraIndicators],
    uraIndicators: [...deal.uraIndicators],
    turnSeat: dealerSeat,
    phase: dealerHand.length % 3 === 2 ? KyokuTurnPhase.Discard : KyokuTurnPhase.Draw,
    lastDiscard: null,
    claimPasses: new Set(),
    pendingClaims: [],
    handEnd: null,
    exhaustiveDraw: null,
  };
}

function applyActionLikeMatchRoom(
  state: KyokuState,
  seat: SeatIndex,
  action: TileGameAction,
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  let current = state;
  if (current.phase === KyokuTurnPhase.Draw && current.turnSeat === seat) {
    current = advanceDrawPhase(current, ruleset);
    if (current.phase === KyokuTurnPhase.ExhaustiveDraw) {
      return { state: current };
    }
  }

  const wire = gameActionToWire(current.tileCatalog, action);
  const result = applyPlayerAction(current, seat, wire, ruleset);
  if (result.error) return result;

  current = result.state;
  if (current.phase === KyokuTurnPhase.Draw && current.turnSeat !== null) {
    current = advanceDrawPhase(current, ruleset);
  }
  return { state: current };
}

function replayLog(record: MatchRecord, ruleset: RiichiRuleset): KyokuState {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) {
    throw new Error('kyokuLog missing deal event');
  }

  let state = kyokuStateFromDeal(deal, record, ruleset);
  for (const event of record.kyokuLog) {
    if (event.kind !== 'playerAction') continue;
    const seatIndex = originalSeatToSeatIndex(event.seat, deal.dealerOriginalSeat);
    const decoded = gameActionFromWire(state.tileCatalog, event.action);
    const applied = applyActionLikeMatchRoom(state, seatIndex, decoded, ruleset);
    if (applied.error) {
      throw new Error(`replay failed: ${applied.error}`);
    }
    state = applied.state;
  }
  return state;
}

function filterLadderLegalActions(
  state: KyokuState,
  seatIndex: SeatIndex,
  ruleset: RiichiRuleset,
  actions: readonly TileGameAction[],
): TileGameAction[] {
  const player = state.players[seatIndex];
  return actions.filter((action) => {
    if (action.kind === GameActionKind.Riichi && player.score < 1000) return false;
    if (action.kind === GameActionKind.Ron && isRonFuriten(state, seatIndex, ruleset)) {
      return false;
    }
    return true;
  });
}

function pickSingleResponse(
  responses: ReadonlyMap<OriginalSeat, TileGameAction>,
): { seat: OriginalSeat; action: TileGameAction } | { error: string } {
  const entries = [...responses.entries()].filter(
    ([, action]) => action.kind !== GameActionKind.Pass,
  );
  if (entries.length === 0) {
    const passOnly = [...responses.entries()];
    if (passOnly.length === 1) return { seat: passOnly[0]![0], action: passOnly[0]![1] };
    return { error: 'expected exactly one acting seat in round v1' };
  }
  if (entries.length > 1) {
    return { error: 'multiple non-pass responses not supported in round v1' };
  }
  return { seat: entries[0]![0], action: entries[0]![1] };
}

function dealerWonHand(state: KyokuState): boolean {
  const summary = state.handEnd;
  if (!summary) return false;
  if (summary.kind === HandEndKind.Tsumo) return summary.winner === 0;
  if (summary.kind === HandEndKind.Ron) return summary.winner === 0;
  return false;
}

function dealerDeclaredTenpaiAtExhaustiveDraw(state: KyokuState): boolean {
  if (!state.exhaustiveDraw) return false;
  return state.exhaustiveDraw.declarations[0] === true;
}

function shouldRenchan(state: KyokuState): boolean {
  if (dealerWonHand(state)) return true;
  if (
    state.handEnd?.kind === HandEndKind.Ryuukyoku &&
    dealerDeclaredTenpaiAtExhaustiveDraw(state)
  ) {
    return true;
  }
  return false;
}

function shouldIncrementHonba(state: KyokuState): boolean {
  if (dealerWonHand(state)) return true;
  if (state.handEnd?.kind === HandEndKind.Ryuukyoku) return true;
  return false;
}

export const ladderMatchEngine: MatchEnginePolicy = {
  project(record, ruleset) {
    return replayLog(record, ruleset);
  },

  legalTileActions(record, seat, ruleset) {
    const deal = latestDealEvent(record.kyokuLog);
    if (!deal) return [];
    const state = replayLog(record, ruleset);
    const seatIndex = originalSeatToSeatIndex(seat, deal.dealerOriginalSeat);
    const legal = getLegalTileActions(state, seatIndex, ruleset);
    return filterLadderLegalActions(state, seatIndex, ruleset, legal);
  },

  resolveRound(record, responses, ruleset) {
    const picked = pickSingleResponse(responses);
    if ('error' in picked) return picked;

    const legal = ladderMatchEngine.legalTileActions(record, picked.seat, ruleset);
    if (!legal.some((candidate) => tileGameActionsEqual(candidate, picked.action))) {
      return { error: 'action not legal for seat' };
    }

    const wire = gameActionToWire(record.tileCatalog, picked.action);
    const events: KyokuEvent[] = [{ kind: 'playerAction', seat: picked.seat, action: wire }];
    return events;
  },

  startMatch(params, ruleset) {
    const deal = generateStandardDeal({
      tileset: ruleset.tileset,
      roundIndex: 0,
      honba: 0,
      riichiSticks: 0,
      seed: params.seed,
    });

    const record: MatchRecord = {
      rulesetId: ruleset.id,
      tileCatalog: ruleset.tileset.catalog,
      match: {
        scores: new Map(params.startingScores),
        roundIndex: 0,
        honba: 0,
        riichiSticks: 0,
        seed: params.seed,
      },
      kyokuLog: [],
    };

    return { record, events: [deal] };
  },

  endKyoku(record, ruleset) {
    const deal = latestDealEvent(record.kyokuLog);
    if (!deal) return { error: 'no deal in kyoku log' };

    const state = replayLog(record, ruleset);
    if (state.phase !== KyokuTurnPhase.Ended || !state.handEnd) {
      return { error: 'hand has not ended' };
    }

    const scores = new Map(record.match.scores);
    const settled = settledScoreFromHandEnd(record, state, ruleset);
    if (settled) {
      applySettledDeltas(scores, settled.deltasByOriginalSeat);
    } else {
      applySettledDeltas(
        scores,
        new Map(
          state.handEnd.scoreDeltas.map((delta, seatIndex) => [
            seatIndexToOriginalSeat(seatIndex as SeatIndex, deal.dealerOriginalSeat),
            delta,
          ]),
        ),
      );
    }

    const riichiSticks = state.riichiSticks;
    let honba = record.match.honba;
    let roundIndex = record.match.roundIndex;

    if (shouldIncrementHonba(state)) {
      honba += 1;
    }

    const renchan = shouldRenchan(state);
    if (!renchan) {
      roundIndex += 1;
      honba = 0;
    }

    const match: MatchContext = {
      scores,
      roundIndex,
      honba,
      riichiSticks,
      seed: record.match.seed,
    };

    const handEndEvents: KyokuEvent[] = [{ kind: 'handEnd' }];

    if (roundIndex >= 4) {
      return {
        match,
        matchContinues: false,
        nextKyokuEvents: [],
        handEndEvents,
      };
    }

    const nextSeed = `${record.match.seed}:kyoku:${roundIndex}:${honba}:${Date.now()}`;
    const nextDeal = generateStandardDeal({
      tileset: ruleset.tileset,
      roundIndex,
      honba,
      riichiSticks,
      seed: nextSeed,
    });

    return {
      match,
      matchContinues: true,
      nextKyokuEvents: [nextDeal],
      handEndEvents,
    };
  },
};
