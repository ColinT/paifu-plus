import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  createAbsentOpenCallMeldPreviewContext,
  createClaimWindowOpenCallMeldPreviewContext,
  getGameActionCandidateTilesForSeat,
  isMeldFormingTileGameAction,
  ORIGINAL_SEATS_COMPASS_ORDER,
  OriginalSeat,
  tileGameActionToGameAction,
  tileGameActionToGameActionWithMeldTiles,
  type ApplyPlayerActionResult,
  KyokuEventKind,
  type KyokuEvent,
  type MatchEnginePolicy,
  type MatchContext,
  type MatchRecord,
  type MatchRuleset,
  type StartMatchResult,
  type TileGameAction,
} from '@paifu/riichi-core';
import { createKanDoraRevealEventsIfKanMeldIncreased } from './draw-discard-kan-wall-effects.js';
import { DrawDiscardMatchLength } from './draw-discard-match-length.js';
import {
  generateDrawDiscardDealForMatch,
  generateInitialDrawDiscardDealForMatch,
} from './generate-draw-discard-deal-for-match.js';
import { getDrawDiscardMultiKyokuMatchProgressAfterHandEnd } from './get-tonpu-match-progress-after-hand-end.js';
import { getDrawDiscardMatchLengthForRuleset } from './is-draw-discard-ruleset.js';
import {
  getLegalClaimWindowActions,
  getStateAfterResolvingClaimWindowIfReady,
} from './draw-discard-claim-replay.js';
import {
  drawForSeat,
  getDealerOriginalSeat,
  getLegalDrawDiscardActions,
  replayDrawDiscardKyoku,
} from './draw-discard-replay.js';
import { originalSeatOrdinal } from '@paifu/riichi-core';
import { isSameTileGameAction } from './tile-game-action-equality.js';

function isPassOnlyLegalAction(legal: readonly TileGameAction[]): boolean {
  const onlyAction = legal[0];
  return legal.length === 1 && onlyAction !== undefined && onlyAction.kind === GameActionKind.Pass;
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
      const actions = getLegalDrawDiscardActions(state, originalSeat, ruleset);
      if (actions.length > 0 && !isPassOnlyLegalAction(actions)) {
        out.set(originalSeat, actions);
      }
    }
    return out;
  },

  legalTileActions(record, seat, ruleset) {
    const state = replayDrawDiscardKyoku(record, ruleset);
    return getLegalDrawDiscardActions(state, seat, ruleset);
  },

  applyPlayerAction(record, seat, action, ruleset): ApplyPlayerActionResult {
    const state = replayDrawDiscardKyoku(record, ruleset);
    const legal = getLegalDrawDiscardActions(state, seat, ruleset);
    const allowed = legal.some((candidate) => isSameTileGameAction(candidate, action));
    if (!allowed) {
      return { ok: false, error: 'illegal action' };
    }
    const meldPreviewContext =
      state.phase === KyokuTurnPhase.ClaimWindow
        ? createClaimWindowOpenCallMeldPreviewContext(seat, state.lastDiscard.seat)
        : createAbsentOpenCallMeldPreviewContext();
    const wireAction = isMeldFormingTileGameAction(action)
      ? tileGameActionToGameActionWithMeldTiles(
          action,
          ruleset,
          getGameActionCandidateTilesForSeat(state, seat),
          state.players[seat].melds,
          meldPreviewContext,
        )
      : tileGameActionToGameAction(action);
    const playerActionEvent = {
      kind: KyokuEventKind.PlayerAction as const,
      seat,
      action: wireAction,
    };
    const stateAfter = replayDrawDiscardKyoku(
      { ...record, kyokuLog: [...record.kyokuLog, playerActionEvent] },
      ruleset,
    );
    const doraEvents = createKanDoraRevealEventsIfKanMeldIncreased(state, stateAfter, ruleset);
    return {
      ok: true,
      events: [playerActionEvent, ...doraEvents],
    };
  },

  nextImplicitAction(record, ruleset) {
    let state = replayDrawDiscardKyoku(record, ruleset);
    state = getStateAfterResolvingClaimWindowIfReady(state, ruleset, drawForSeat);
    if (state.phase !== KyokuTurnPhase.ClaimWindow) {
      return null;
    }
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const legal = getLegalClaimWindowActions(state, originalSeat, ruleset);
      if (!isPassOnlyLegalAction(legal)) {
        continue;
      }
      const passEvent: KyokuEvent = {
        kind: KyokuEventKind.PlayerAction,
        seat: originalSeat,
        action: { kind: GameActionKind.Pass },
      };
      const stateAfter = replayDrawDiscardKyoku(
        { ...record, kyokuLog: [...record.kyokuLog, passEvent] },
        ruleset,
      );
      const doraEvents = createKanDoraRevealEventsIfKanMeldIncreased(state, stateAfter, ruleset);
      return [passEvent, ...doraEvents];
    }
    return null;
  },

  startMatch(params, ruleset): StartMatchResult {
    const deal = generateInitialDrawDiscardDealForMatch(ruleset, params.seed);
    const record: MatchRecord = {
      rulesetId: ruleset.id,
      tileCatalog: ruleset.tileset.catalog,
      match: {
        scores: new Map(params.startingScores),
        roundIndex: 0,
        honba: 0,
        riichiSticks: 0,
        seed: params.seed,
        opponentTedashiAnimationSeed: params.opponentTedashiAnimationSeed,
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
    if (state.handEnd === undefined) {
      return { error: 'ended hand missing handEnd summary' };
    }
    const scores = new Map(record.match.scores);
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const ordinal = originalSeatOrdinal(originalSeat);
      const current = scores.get(originalSeat) ?? ruleset.startingScore;
      const scoreDelta = state.handEnd.scoreDeltas[ordinal];
      if (scoreDelta === undefined) {
        throw new Error('hand end score delta missing for seat');
      }
      scores.set(originalSeat, current + scoreDelta);
    }
    const handEndEvents: KyokuEvent[] = [{ kind: KyokuEventKind.HandEnd }];
    const matchLength = getDrawDiscardMatchLengthForRuleset(ruleset);
    const matchAfterScores: MatchContext = {
      ...record.match,
      scores,
      roundIndex: state.round,
      honba: state.honba,
      riichiSticks: state.riichiSticks,
    };

    if (matchLength === DrawDiscardMatchLength.OneKyoku) {
      return {
        match: matchAfterScores,
        isMatchContinuing: false,
        nextKyokuEvents: [],
        handEndEvents,
        matchEndPayments: [],
      };
    }

    const multiKyokuProgress = getDrawDiscardMultiKyokuMatchProgressAfterHandEnd({
      matchLength,
      matchBeforeScores: scores,
      match: matchAfterScores,
      endedKyoku: state,
      handEnd: state.handEnd,
    });
    if (!multiKyokuProgress.isMatchContinuing || multiKyokuProgress.dealParams === null) {
      return {
        match: multiKyokuProgress.match,
        isMatchContinuing: false,
        nextKyokuEvents: [],
        handEndEvents,
        matchEndPayments: multiKyokuProgress.matchEndPayments,
      };
    }

    const nextDeal = generateDrawDiscardDealForMatch(
      ruleset,
      multiKyokuProgress.match,
      multiKyokuProgress.dealParams,
    );
    return {
      match: multiKyokuProgress.match,
      isMatchContinuing: true,
      nextKyokuEvents: [nextDeal],
      handEndEvents,
      matchEndPayments: [],
    };
  },
};

export { getDealerOriginalSeat };
