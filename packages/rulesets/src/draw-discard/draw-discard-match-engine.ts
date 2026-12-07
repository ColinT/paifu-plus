import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  OriginalSeat,
  latestDealEvent,
  gameActionToWire,
  originalSeatFromWireSeat,
  type ApplyPlayerActionResult,
  KyokuEventKind,
  type KyokuEvent,
  type KyokuState,
  type MatchEnginePolicy,
  type MatchRecord,
  type MatchRuleset,
  type SeatIndex,
  type StartMatchResult,
  type TileGameAction,
} from '@paifu/riichi-core';
import { generateDrawDiscardDeal } from './draw-discard-wall.js';
import { legalDiscardActions, replayDrawDiscardKyoku } from './draw-discard-replay.js';

function originalSeatForIndex(seat: SeatIndex): OriginalSeat {
  return originalSeatFromWireSeat(seat);
}

export const drawDiscardMatchEngine: MatchEnginePolicy = {
  project(record, ruleset) {
    return replayDrawDiscardKyoku(record, ruleset);
  },

  legalTileActionsBySeat(record, ruleset) {
    const state = replayDrawDiscardKyoku(record, ruleset);
    const out = new Map<OriginalSeat, readonly TileGameAction[]>();
    if (state.phase === KyokuTurnPhase.Ended) return out;
    for (const seat of [0, 1, 2, 3] as const) {
      const actions = legalDiscardActions(state, seat);
      if (actions.length > 0) {
        out.set(originalSeatForIndex(seat), actions);
      }
    }
    return out;
  },

  legalTileActions(record, seat, ruleset) {
    const state = replayDrawDiscardKyoku(record, ruleset);
    const seatIndex = [0, 1, 2, 3].find(
      (index) => originalSeatForIndex(index as SeatIndex) === seat,
    ) as SeatIndex | undefined;
    if (seatIndex === undefined) return [];
    return legalDiscardActions(state, seatIndex);
  },

  applyPlayerAction(record, seat, action, ruleset): ApplyPlayerActionResult {
    if (action.kind !== GameActionKind.Discard) {
      return { ok: false, error: 'only discard is legal in draw-discard demo' };
    }
    const state = replayDrawDiscardKyoku(record, ruleset);
    const seatIndex = [0, 1, 2, 3].find(
      (index) => originalSeatForIndex(index as SeatIndex) === seat,
    ) as SeatIndex | undefined;
    if (seatIndex === undefined) return { ok: false, error: 'invalid seat' };
    const legal = legalDiscardActions(state, seatIndex);
    const allowed = legal.some(
      (candidate) =>
        candidate.kind === GameActionKind.Discard &&
        candidate.tile === action.tile &&
        candidate.source === action.source,
    );
    if (!allowed) return { ok: false, error: 'illegal discard' };
    return {
      ok: true,
      events: [
        {
          kind: KyokuEventKind.PlayerAction,
          seat,
          action: gameActionToWire(record.tileCatalog, action),
        },
      ],
    };
  },

  nextImplicitAction() {
    return null;
  },

  startMatch(params, ruleset): StartMatchResult {
    const deal = generateDrawDiscardDeal({
      tileset: ruleset.tileset,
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
    const state = replayDrawDiscardKyoku(record, ruleset);
    if (state.phase !== KyokuTurnPhase.Ended) {
      return { error: 'hand has not ended' };
    }
    const handEndEvents: KyokuEvent[] = [{ kind: KyokuEventKind.HandEnd }];
    return {
      match: record.match,
      matchContinues: false,
      nextKyokuEvents: [],
      handEndEvents,
    };
  },
};
