import { HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  OriginalSeat,
  latestDealEvent,
  seatIndexToOriginalSeat,
  type KyokuEvent,
  type KyokuState,
  type MatchContext,
  type MatchEnginePolicy,
  type MatchRecord,
  type RiichiRuleset,
  type SeatIndex,
  type StartMatchParams,
  type StartMatchResult,
} from '@paifu/riichi-core';
import {
  applyPlayerActionToLog,
  legalTileActionsBySeat,
  nextImplicitPassAction,
} from './ladder-action-round.js';
import { settledScoreFromHandEnd } from './ladder-hand-settlement.js';
import { replayKyokuFromRecord } from './ladder-replay.js';
import { generateStandardDeal } from './ladder-wall.js';

function applySettledDeltas(
  scores: Map<OriginalSeat, number>,
  deltas: ReadonlyMap<OriginalSeat, number>,
): void {
  for (const [seat, delta] of deltas) {
    scores.set(seat, (scores.get(seat) ?? 0) + delta);
  }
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
    return replayKyokuFromRecord(record, ruleset);
  },

  legalTileActionsBySeat(record, ruleset) {
    return legalTileActionsBySeat(record, ruleset);
  },

  legalTileActions(record, seat, ruleset) {
    return legalTileActionsBySeat(record, ruleset).get(seat) ?? [];
  },

  applyPlayerAction(record, seat, action, ruleset) {
    return applyPlayerActionToLog(record, seat, action, ruleset);
  },

  nextImplicitAction(record, ruleset) {
    return nextImplicitPassAction(record, ruleset);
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

    const state = replayKyokuFromRecord(record, ruleset);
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
