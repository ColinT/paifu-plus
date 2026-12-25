import { ExhaustiveDrawDeclarationMode, RiichiInPlayDiscardMode } from '@paifu/game-protocol';
import {
  ChiitoitsuMode,
  getStandardCalledTileSlotIndexForSeatRelation,
  getStandardKanCompleteHandSizeForMelds,
  type EndKyokuMatchContinuation,
  type EndKyokuMatchContinuationContext,
  type MatchRuleset,
} from '@paifu/riichi-core';
import type { RegisteredMatchRuleset } from '../registered-match-ruleset.js';
import type { AgariYakuDefinition } from '@paifu/riichi-core';
import { getStandardRiichiAgariCanonicalTileId } from './agari/agari-canonical-tile-id.js';
import { KOKUSHI_AGARI_TILE_IDS } from './agari/agari-tile-sets.js';
import { DRAW_DISCARD_AGARI_YAKU_DEFINITIONS } from './draw-discard-agari-yaku-definitions.js';
import { getDrawDiscardGameActionMeldTiles } from './draw-discard-game-action-meld-tiles.js';
import { getDrawDiscardSnapshotMeldForViewer } from './draw-discard-snapshot-meld.js';
import { drawDiscardMatchEngine } from './draw-discard-match-engine.js';
import { LADDER_YONMA_OPEN_CALL_POLICY } from './draw-discard-open-call-policy.js';
import {
  DRAW_DISCARD_DEMO_WALL_POLICY,
  isStandardRiichiKanDoraIndicatorRevealedForKan,
} from './draw-discard-ruleset-wall-policy.js';
import { DRAW_DISCARD_CHI_SEQUENCE_TRIPLES } from './draw-discard-chi-sequence-triple.js';
import { getLadderYonmaAkaDoraHan } from './scoring/get-ladder-yonma-aka-dora-han.js';
import { ladderYonmaDrawDiscardTileset } from './yonma-ladder-catalog.js';
import { isAllOccupiedAndReady, type LobbySeatSnapshot } from '../lobby-ruleset.js';

const LADDER_YONMA_NORMAL_HAND_SIZE = 14;

export function createLadderYonmaRegisteredMatchRuleset(options: {
  readonly id: string;
  readonly displayName: string;
  readonly cpuMoveDelayMilliseconds: number;
  readonly getEndKyokuMatchContinuation: (
    context: EndKyokuMatchContinuationContext,
  ) => EndKyokuMatchContinuation;
  readonly isReadyToStart?: (seats: readonly LobbySeatSnapshot[]) => boolean;
}): RegisteredMatchRuleset {
  const ruleset: RegisteredMatchRuleset = {
    id: options.id,
    displayName: options.displayName,
    tileset: ladderYonmaDrawDiscardTileset(),
    seatCount: 4,
    normalHandSize: LADDER_YONMA_NORMAL_HAND_SIZE,
    diceCount: 2,
    startingScore: 25_000,
    exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
    riichiInPlayDiscardMode: RiichiInPlayDiscardMode.AutomaticTsumogiri,
    openCallPolicy: LADDER_YONMA_OPEN_CALL_POLICY,
    cpuMoveDelayMilliseconds: options.cpuMoveDelayMilliseconds,
    wallPolicy: DRAW_DISCARD_DEMO_WALL_POLICY,
    isKanDoraIndicatorRevealedForKan: isStandardRiichiKanDoraIndicatorRevealedForKan,
    matchEngine: drawDiscardMatchEngine,
    chiitoitsuMode: ChiitoitsuMode.Standard,
    kokushiMusouTileIds: KOKUSHI_AGARI_TILE_IDS,
    getAgariCanonicalTileId: getStandardRiichiAgariCanonicalTileId,
    getAkaDoraHan: getLadderYonmaAkaDoraHan,
    chiSequences: DRAW_DISCARD_CHI_SEQUENCE_TRIPLES,
    agariYakuDefinitions: DRAW_DISCARD_AGARI_YAKU_DEFINITIONS as readonly AgariYakuDefinition[],
    getEndKyokuMatchContinuation: options.getEndKyokuMatchContinuation,
    getCompleteHandSizeForMelds(melds) {
      return getStandardKanCompleteHandSizeForMelds(LADDER_YONMA_NORMAL_HAND_SIZE, melds);
    },
    getGameActionMeldTiles(action, candidateTiles, existingMelds, meldPreviewContext) {
      return getDrawDiscardGameActionMeldTiles(
        ruleset.tileset.catalog,
        action,
        candidateTiles,
        existingMelds,
        {
          tilePlacementMode: LADDER_YONMA_OPEN_CALL_POLICY.tilePlacementMode,
          meldPreviewContext,
          getCalledTileSlotIndexForSeatRelation(relation, meldTileCount) {
            return getStandardCalledTileSlotIndexForSeatRelation(relation, meldTileCount);
          },
        },
      );
    },
    getSnapshotMeldForViewer(meld, meldOwnerOriginalSeat, viewerOriginalSeat) {
      return getDrawDiscardSnapshotMeldForViewer(
        ruleset.tileset.catalog,
        meld,
        meldOwnerOriginalSeat,
        viewerOriginalSeat,
      );
    },
    getCalledTileSlotIndexForSeatRelation(relation, meldTileCount) {
      return getStandardCalledTileSlotIndexForSeatRelation(relation, meldTileCount);
    },
    isReadyToStart(seats) {
      if (options.isReadyToStart !== undefined) {
        return options.isReadyToStart(seats);
      }
      if (seats.length !== ruleset.seatCount) {
        return false;
      }
      return isAllOccupiedAndReady(seats);
    },
  };
  return ruleset;
}
