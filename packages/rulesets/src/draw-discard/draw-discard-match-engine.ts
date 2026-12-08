import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  OriginalSeat,
  gameActionToWire,
  type ApplyPlayerActionResult,
  KyokuEventKind,
  type KyokuEvent,
  type MatchEnginePolicy,
  type MatchRecord,
  type MatchRuleset,
  type StartMatchResult,
  type TileGameAction,
} from '@paifu/riichi-core';
import { generateDrawDiscardDeal } from './draw-discard-wall.js';
import {
  getDealerOriginalSeat,
  legalDiscardActions,
  replayDrawDiscardKyoku,
} from './draw-discard-replay.js';

export const drawDiscardMatchEngine: MatchEnginePolicy = {
  project(record, ruleset) {
    return replayDrawDiscardKyoku(record, ruleset);
  },

  legalTileActionsBySeat(record, ruleset) {
    const state = replayDrawDiscardKyoku(record, ruleset);
    const dealerOriginalSeat = getDealerOriginalSeat(record);
    const out = new Map<OriginalSeat, readonly TileGameAction[]>();
    if (state.phase === KyokuTurnPhase.Ended) return out;
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const actions = legalDiscardActions(state, dealerOriginalSeat, originalSeat);
      if (actions.length > 0) {
        out.set(originalSeat, actions);
      }
    }
    return out;
  },

  legalTileActions(record, seat, ruleset) {
    const state = replayDrawDiscardKyoku(record, ruleset);
    const dealerOriginalSeat = getDealerOriginalSeat(record);
    return legalDiscardActions(state, dealerOriginalSeat, seat);
  },

  applyPlayerAction(record, seat, action, ruleset): ApplyPlayerActionResult {
    if (action.kind !== GameActionKind.Discard) {
      return { ok: false, error: 'only discard is legal in draw-discard demo' };
    }
    const state = replayDrawDiscardKyoku(record, ruleset);
    const dealerOriginalSeat = getDealerOriginalSeat(record);
    const legal = legalDiscardActions(state, dealerOriginalSeat, seat);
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
