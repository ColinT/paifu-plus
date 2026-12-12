import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  OriginalSeat,
  tileGameActionToGameAction,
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
  legalClaimWindowActions,
  getStateAfterResolvingClaimWindowIfReady,
} from './draw-discard-claim-replay.js';
import {
  drawForSeat,
  getDealerOriginalSeat,
  legalDrawDiscardActions,
  replayDrawDiscardKyoku,
} from './draw-discard-replay.js';

function isPassOnlyLegalAction(legal: readonly TileGameAction[]): boolean {
  return legal.length === 1 && legal[0]!.kind === GameActionKind.Pass;
}

export const drawDiscardMatchEngine: MatchEnginePolicy = {
  project(record, ruleset) {
    return replayDrawDiscardKyoku(record, ruleset);
  },

  legalTileActionsBySeat(record, ruleset) {
    const state = replayDrawDiscardKyoku(record, ruleset);
    const out = new Map<OriginalSeat, readonly TileGameAction[]>();
    if (state.phase === KyokuTurnPhase.Ended) return out;
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const actions = legalDrawDiscardActions(state, originalSeat, ruleset);
      if (actions.length > 0 && !isPassOnlyLegalAction(actions)) {
        out.set(originalSeat, actions);
      }
    }
    return out;
  },

  legalTileActions(record, seat, ruleset) {
    const state = replayDrawDiscardKyoku(record, ruleset);
    return legalDrawDiscardActions(state, seat, ruleset);
  },

  applyPlayerAction(record, seat, action, ruleset): ApplyPlayerActionResult {
    const state = replayDrawDiscardKyoku(record, ruleset);
    const legal = legalDrawDiscardActions(state, seat, ruleset);
    const allowed = legal.some((candidate) => tileGameActionsMatch(candidate, action));
    if (!allowed) {
      return { ok: false, error: 'illegal action' };
    }
    return {
      ok: true,
      events: [
        {
          kind: KyokuEventKind.PlayerAction,
          seat,
          action: tileGameActionToGameAction(action),
        },
      ],
    };
  },

  nextImplicitAction(record, ruleset) {
    let state = replayDrawDiscardKyoku(record, ruleset);
    state = getStateAfterResolvingClaimWindowIfReady(state, ruleset, drawForSeat);
    if (state.phase !== KyokuTurnPhase.ClaimWindow) {
      return null;
    }
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const legal = legalClaimWindowActions(state, originalSeat, ruleset);
      if (!isPassOnlyLegalAction(legal)) {
        continue;
      }
      return {
        kind: KyokuEventKind.PlayerAction,
        seat: originalSeat,
        action: { kind: GameActionKind.Pass },
      };
    }
    return null;
  },

  startMatch(params, ruleset): StartMatchResult {
    const deal = generateDrawDiscardDeal({
      tileset: ruleset.tileset,
      seed: params.seed,
      normalHandSize: ruleset.normalHandSize,
      diceCount: ruleset.diceCount,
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
      isMatchContinuing: false,
      nextKyokuEvents: [],
      handEndEvents,
    };
  },
};

function tileGameActionsMatch(left: TileGameAction, right: TileGameAction): boolean {
  if (left.kind !== right.kind) {
    return false;
  }
  if (left.kind === GameActionKind.Discard && right.kind === GameActionKind.Discard) {
    return left.tileId === right.tileId && left.source === right.source;
  }
  if (left.kind === GameActionKind.Chi && right.kind === GameActionKind.Chi) {
    return left.tiles[0] === right.tiles[0] && left.tiles[1] === right.tiles[1];
  }
  return true;
}

export { getDealerOriginalSeat };
