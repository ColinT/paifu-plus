import {
  CpuCharacterId,
  ExhaustiveDrawDeclarationMode,
  OriginalSeatAssignmentMode,
  OriginalSeatRandomizationMethod,
  RiichiInPlayDiscardMode,
} from '@paifu/game-protocol';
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
import { LADDER_AGARI_YAKU_DEFINITIONS } from './ladder-agari-yaku-definitions.js';
import { getRiichiGameActionMeldTiles } from './game-action-meld-tiles.js';
import { getRiichiSnapshotMeldForViewer } from './snapshot-meld.js';
import { riichiMatchEngine } from './match-engine.js';
import { LADDER_YONMA_OPEN_CALL_POLICY } from './open-call-policy.js';
import {
  LADDER_YONMA_WALL_POLICY,
  isStandardRiichiKanDoraIndicatorRevealedForKan,
} from './wall-policy.js';
import { LADDER_YONMA_CHI_SEQUENCE_TRIPLES } from './chi-sequence-triple.js';
import { getLadderYonmaAkaDoraHan } from './scoring/get-ladder-yonma-aka-dora-han.js';
import { isLadderYonmaRenchanAfterHandEnd } from './is-ladder-yonma-renchan-after-hand-end.js';
import { ladderYonmaTileset } from './yonma-ladder-catalog.js';
import { isAllOccupiedAndReady, type LobbySeatSnapshot } from '../lobby-ruleset.js';
import { getLadderCpuDecisionProfile } from './cpu/ladder-cpu-decision-profile.js';

const LADDER_YONMA_NORMAL_HAND_SIZE = 14;

export function createLadderYonmaRegisteredMatchRuleset(options: {
  readonly id: string;
  readonly displayName: string;
  readonly cpuMoveDelayMilliseconds: number;
  readonly getEndKyokuMatchContinuation: (
    ruleset: MatchRuleset,
    context: EndKyokuMatchContinuationContext,
  ) => EndKyokuMatchContinuation;
  readonly isReadyToStart?: (seats: readonly LobbySeatSnapshot[]) => boolean;
}): RegisteredMatchRuleset {
  const ruleset: RegisteredMatchRuleset = {
    id: options.id,
    displayName: options.displayName,
    tileset: ladderYonmaTileset(),
    seatCount: 4,
    normalHandSize: LADDER_YONMA_NORMAL_HAND_SIZE,
    diceCount: 2,
    startingScore: 25_000,
    exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
    riichiInPlayDiscardMode: RiichiInPlayDiscardMode.AutomaticTsumogiri,
    originalSeatAssignmentMode: OriginalSeatAssignmentMode.Randomized,
    originalSeatRandomizationMethod: OriginalSeatRandomizationMethod.Automatic,
    openCallPolicy: LADDER_YONMA_OPEN_CALL_POLICY,
    cpuMoveDelayMilliseconds: options.cpuMoveDelayMilliseconds,
    wallPolicy: LADDER_YONMA_WALL_POLICY,
    isKanDoraIndicatorRevealedForKan: isStandardRiichiKanDoraIndicatorRevealedForKan,
    matchEngine: riichiMatchEngine,
    chiitoitsuMode: ChiitoitsuMode.Standard,
    kokushiMusouTileIds: KOKUSHI_AGARI_TILE_IDS,
    getAgariCanonicalTileId: getStandardRiichiAgariCanonicalTileId,
    getAkaDoraHan: getLadderYonmaAkaDoraHan,
    chiSequences: LADDER_YONMA_CHI_SEQUENCE_TRIPLES,
    agariYakuDefinitions: LADDER_AGARI_YAKU_DEFINITIONS as readonly AgariYakuDefinition[],
    isRenchanAfterHandEnd: isLadderYonmaRenchanAfterHandEnd,
    getEndKyokuMatchContinuation(context) {
      return options.getEndKyokuMatchContinuation(ruleset, context);
    },
    getCompleteHandSizeForMelds(melds) {
      return getStandardKanCompleteHandSizeForMelds(LADDER_YONMA_NORMAL_HAND_SIZE, melds);
    },
    getGameActionMeldTiles(action, candidateTiles, existingMelds, meldPreviewContext) {
      return getRiichiGameActionMeldTiles(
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
      return getRiichiSnapshotMeldForViewer(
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
    getDefaultCpuCharacterId() {
      return CpuCharacterId.Ladder;
    },
    getCpuDecisionProfile(cpuCharacterId) {
      return getLadderCpuDecisionProfile(cpuCharacterId);
    },
  };
  return ruleset;
}
