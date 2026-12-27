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
  assertOriginalSeatByLobbyChairIndexIsPermutation,
} from '@paifu/riichi-core';
import { createKanDoraRevealEventsIfKanMeldIncreased } from './kan-wall-effects.js';
import {
  generateRiichiDealForMatch,
  generateInitialRiichiDealForMatch,
} from './generate-deal-for-match.js';
import {
  getLegalClaimWindowActions,
  getStateAfterResolvingClaimWindowIfReady,
} from './claim-replay.js';
import {
  drawForSeat,
  getDealerOriginalSeat,
  getLegalRiichiActions,
  replayRiichiKyoku,
} from './replay.js';
import { originalSeatOrdinal } from '@paifu/riichi-core';
import { isSameTileGameAction } from './tile-game-action-equality.js';

function isPassOnlyLegalAction(legal: readonly TileGameAction[]): boolean {
  const onlyAction = legal[0];
  return legal.length === 1 && onlyAction !== undefined && onlyAction.kind === GameActionKind.Pass;
}

export const riichiMatchEngine: MatchEnginePolicy = {
  project(record, ruleset) {
    return replayRiichiKyoku(record, ruleset);
  },

  legalTileActionsBySeat(record, ruleset) {
    const state = replayRiichiKyoku(record, ruleset);
    const out = new Map<OriginalSeat, readonly TileGameAction[]>();
    if (state.phase === KyokuTurnPhase.Ended) return out;
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const actions = getLegalRiichiActions(state, originalSeat, ruleset);
      if (actions.length > 0 && !isPassOnlyLegalAction(actions)) {
        out.set(originalSeat, actions);
      }
    }
    return out;
  },

  legalTileActions(record, seat, ruleset) {
    const state = replayRiichiKyoku(record, ruleset);
    return getLegalRiichiActions(state, seat, ruleset);
  },

  applyPlayerAction(record, seat, action, ruleset): ApplyPlayerActionResult {
    const state = replayRiichiKyoku(record, ruleset);
    const legal = getLegalRiichiActions(state, seat, ruleset);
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
    const stateAfter = replayRiichiKyoku(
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
    let state = replayRiichiKyoku(record, ruleset);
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
      const stateAfter = replayRiichiKyoku(
        { ...record, kyokuLog: [...record.kyokuLog, passEvent] },
        ruleset,
      );
      const doraEvents = createKanDoraRevealEventsIfKanMeldIncreased(state, stateAfter, ruleset);
      return [passEvent, ...doraEvents];
    }
    return null;
  },

  startMatch(params, ruleset): StartMatchResult {
    assertOriginalSeatByLobbyChairIndexIsPermutation(
      params.originalSeatByLobbyChairIndex,
      ruleset.seatCount,
    );
    const deal = generateInitialRiichiDealForMatch(ruleset, params.seed);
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
        originalSeatByLobbyChairIndex: params.originalSeatByLobbyChairIndex,
      },
      kyokuLog: [],
    };
    return { record, events: [deal] };
  },

  endKyoku(record, ruleset) {
    const state = replayRiichiKyoku(record, ruleset);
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
    const matchAfterScores: MatchContext = {
      ...record.match,
      scores,
      roundIndex: state.round,
      honba: state.honba,
      riichiSticks: state.riichiSticks,
    };

    const continuation = ruleset.getEndKyokuMatchContinuation({
      matchBeforeScores: scores,
      match: matchAfterScores,
      endedKyoku: state,
      handEnd: state.handEnd,
    });

    if (!continuation.isMatchContinuing || continuation.nextDealParams === null) {
      return {
        match: continuation.match,
        isMatchContinuing: false,
        nextKyokuEvents: [],
        handEndEvents,
        matchEndPayments: continuation.matchEndPayments,
      };
    }

    const nextDeal = generateRiichiDealForMatch(
      ruleset,
      continuation.match,
      continuation.nextDealParams,
    );
    return {
      match: continuation.match,
      isMatchContinuing: true,
      nextKyokuEvents: [nextDeal],
      handEndEvents,
      matchEndPayments: [],
    };
  },
};

export { getDealerOriginalSeat };
