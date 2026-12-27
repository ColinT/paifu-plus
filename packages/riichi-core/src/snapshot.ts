import {
  concealedTilesAllHidden,
  concealedTilesAllShown,
  KyokuTurnPhase,
  MatchGamePhase,
  MatchSnapshotHandKind,
  PlayerRiichiDeclaration,
  type GameAction,
  type MatchSnapshot,
  type MatchSnapshotHand,
  type MatchSnapshotHandEndReview,
  type Player,
  type SnapshotSeatState,
} from '@paifu/game-protocol';
import { bindPlayerIds } from './bind-player-ids.js';
import { toKyoku } from './to-kyoku.js';
import type { KyokuState } from './kyoku-state.js';
import type { MatchRecord } from './match-log/match-record.js';
import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  originalSeatOrdinal,
  type OriginalSeat,
} from './seats/original-seat.js';
import { MatchSeatBindingKind, type MatchSeatBindings } from './match-seat-binding.js';
import {
  createAbsentOpenCallMeldPreviewContext,
  createClaimWindowOpenCallMeldPreviewContext,
} from './open-call-meld-preview-context.js';
import type { MatchRuleset } from './match-ruleset.js';
import {
  getGameActionCandidateTilesForSeat,
  isMeldFormingTileGameAction,
  tileGameActionToGameAction,
  tileGameActionToGameActionWithMeldTiles,
} from './wire-game-action.js';

function createEmptySnapshotSeats(): SnapshotSeatState[] {
  return [{ occupied: false }, { occupied: false }, { occupied: false }, { occupied: false }];
}

function setSnapshotSeatPlayer(seats: SnapshotSeatState[], player: Player): void {
  seats[originalSeatOrdinal(player.originalSeat)] = { occupied: true, player };
}

function buildMatchSnapshotHand(
  kyoku: KyokuState | null,
  viewerOriginalSeat: OriginalSeat | null,
  legalActions: GameAction[],
): MatchSnapshotHand {
  if (!kyoku || viewerOriginalSeat === null) {
    return { kind: MatchSnapshotHandKind.Absent };
  }
  const concealed = concealedTilesAllShown(kyoku.players[viewerOriginalSeat].concealedTileIds);
  return {
    kind: MatchSnapshotHandKind.Shown,
    kyoku: toKyoku(kyoku, viewerOriginalSeat),
    selfOriginalSeat: viewerOriginalSeat,
    concealed,
    legalActions,
  };
}

/**
 * Per-recipient `match_snapshot`: only information that seat (or spectator with null seat) may
 * know — own hand on `hand.concealed`, opponents via hidden `concealedTiles`, open melds via
 * {@link MatchRuleset.getSnapshotMeldForViewer}, wall via `wallRemaining` and redacted `wall`.
 * `hand.legalActions` is computed only for `viewerOriginalSeat` (never other seats’ legal sets).
 * Full authority stays on {@link MatchRecord} / engine state.
 */
export function buildMatchSnapshotFromRecord(
  rulesetId: string,
  revision: number,
  gamePhase: MatchGamePhase,
  seatBindings: MatchSeatBindings,
  record: MatchRecord | null,
  viewerOriginalSeat: OriginalSeat | null,
  ruleset: MatchRuleset,
  handEndReview: MatchSnapshotHandEndReview | undefined = undefined,
): MatchSnapshot {
  const engine = ruleset.matchEngine;
  const catalog = record?.tileCatalog ?? ruleset.tileset.catalog;
  const tileCatalog = [...catalog.definitionTileIds];
  let kyoku: KyokuState | null = null;
  if (record && engine && record.kyokuLog.length > 0) {
    kyoku = bindPlayerIds(engine.project(record, ruleset), seatBindings);
  }

  const seats = createEmptySnapshotSeats();
  if (kyoku) {
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const player = kyoku.players[originalSeat];
      const concealedCount = player.concealedTileIds.length;
      const scoreFromMatch =
        gamePhase === MatchGamePhase.HandEnd && record !== null
          ? record.match.scores.get(originalSeat)
          : undefined;
      setSnapshotSeatPlayer(seats, {
        originalSeat,
        playerId: player.playerId,
        displayName: player.displayName,
        score: scoreFromMatch ?? player.score,
        riichiDeclaration: player.riichiDeclaration,
        melds: player.melds.map((meld) =>
          ruleset.getSnapshotMeldForViewer(meld, originalSeat, viewerOriginalSeat),
        ),
        discards: player.discards.map((pondEntry) => ({
          tileId: pondEntry.tileId,
          isTsumogiri: pondEntry.isTsumogiri,
        })),
        concealedCount,
        ...(originalSeat !== viewerOriginalSeat && concealedCount > 0
          ? { concealedTiles: concealedTilesAllHidden(concealedCount) }
          : {}),
      });
    }
  } else {
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const binding = seatBindings[originalSeat];
      if (binding.kind === MatchSeatBindingKind.Vacant) continue;
      const score = record?.match.scores.get(originalSeat) ?? ruleset.startingScore;
      setSnapshotSeatPlayer(seats, {
        originalSeat,
        playerId: binding.playerId,
        displayName: binding.displayName,
        score,
        riichiDeclaration: PlayerRiichiDeclaration.None,
        melds: [],
        discards: [],
        concealedCount: 0,
      });
    }
  }

  let legalActions: GameAction[] = [];
  if (
    record &&
    engine &&
    kyoku &&
    viewerOriginalSeat !== null &&
    kyoku.phase !== KyokuTurnPhase.Ended
  ) {
    const tileActions = engine.legalTileActions(record, viewerOriginalSeat, ruleset);
    const candidateTiles = getGameActionCandidateTilesForSeat(kyoku, viewerOriginalSeat);
    const existingMelds = kyoku.players[viewerOriginalSeat].melds;
    const meldPreviewContext =
      kyoku.phase === KyokuTurnPhase.ClaimWindow
        ? createClaimWindowOpenCallMeldPreviewContext(viewerOriginalSeat, kyoku.lastDiscard.seat)
        : createAbsentOpenCallMeldPreviewContext();
    legalActions = tileActions.map((action) =>
      isMeldFormingTileGameAction(action)
        ? tileGameActionToGameActionWithMeldTiles(
            action,
            ruleset,
            candidateTiles,
            existingMelds,
            meldPreviewContext,
          )
        : tileGameActionToGameAction(action),
    );
  }

  const hand = buildMatchSnapshotHand(kyoku, viewerOriginalSeat, legalActions);

  const snapshot: MatchSnapshot = {
    rulesetId,
    revision,
    gamePhase,
    tileCatalog,
    exhaustiveDrawDeclarationMode: ruleset.exhaustiveDrawDeclarationMode,
    riichiInPlayDiscardMode: ruleset.riichiInPlayDiscardMode,
    originalSeatAssignmentMode: ruleset.originalSeatAssignmentMode,
    originalSeatRandomizationMethod: ruleset.originalSeatRandomizationMethod,
    seats,
    hand,
  };

  const handEndReviewFields =
    gamePhase === MatchGamePhase.HandEnd && handEndReview !== undefined ? { handEndReview } : {};

  if (record !== null && hand.kind === MatchSnapshotHandKind.Shown) {
    return {
      ...snapshot,
      opponentTedashiAnimationSeed: record.match.opponentTedashiAnimationSeed,
      ...handEndReviewFields,
    };
  }

  return { ...snapshot, ...handEndReviewFields };
}
