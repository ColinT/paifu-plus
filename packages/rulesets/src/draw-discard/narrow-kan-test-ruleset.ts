import { ExhaustiveDrawDeclarationMode, RiichiInPlayDiscardMode } from '@paifu/game-protocol';
import {
  getStandardCalledTileSlotIndexForSeatRelation,
  getStandardKanCompleteHandSizeForMelds,
  type MatchRuleset,
} from '@paifu/riichi-core';
import { createGameRulesetRegistration } from '../game-ruleset-registration.js';
import { RulesetRegistryMember } from '../ruleset-registry-member.js';
import { getDrawDiscardGameActionMeldTiles } from './draw-discard-game-action-meld-tiles.js';
import { getDrawDiscardSnapshotMeldForViewer } from './draw-discard-snapshot-meld.js';
import { drawDiscardMatchEngine } from './draw-discard-match-engine.js';
import { LADDER_YONMA_OPEN_CALL_POLICY } from './draw-discard-open-call-policy.js';
import {
  isStandardRiichiKanDoraIndicatorRevealedForKan,
  NARROW_KAN_TEST_WALL_POLICY,
} from './draw-discard-ruleset-wall-policy.js';
import { getStandardRiichiAgariCanonicalTileId } from './agari/agari-canonical-tile-id.js';
import { getZeroAkaDoraHan } from './scoring/get-zero-aka-dora-han.js';
import { narrowKanTestDrawDiscardTileset } from './narrow-kan-test-catalog.js';

export const narrowKanTestDrawDiscardRulesetWireId = 'narrow-kan-test-demo' as const;

const NARROW_KAN_TEST_NORMAL_HAND_SIZE = 14;
const NARROW_KAN_TEST_CPU_MOVE_DELAY_MILLISECONDS = 2_000;

/**
 * Same draw/discard mechanics as {@link drawDiscardDemoRuleset}, but on a narrow man-plus-honors
 * tileset (17 catalog types instead of 37) so hands collect 3-4 matching tiles often, for
 * exercising ankan/daiminkan/kakan without relying on a long, unlikely random draw sequence.
 */
export const narrowKanTestDrawDiscardRuleset: MatchRuleset = {
  id: narrowKanTestDrawDiscardRulesetWireId,
  tileset: narrowKanTestDrawDiscardTileset(),
  seatCount: 4,
  normalHandSize: NARROW_KAN_TEST_NORMAL_HAND_SIZE,
  diceCount: 2,
  startingScore: 25_000,
  exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
  riichiInPlayDiscardMode: RiichiInPlayDiscardMode.AutomaticTsumogiri,
  openCallPolicy: LADDER_YONMA_OPEN_CALL_POLICY,
  cpuMoveDelayMilliseconds: NARROW_KAN_TEST_CPU_MOVE_DELAY_MILLISECONDS,
  wallPolicy: NARROW_KAN_TEST_WALL_POLICY,
  isKanDoraIndicatorRevealedForKan: isStandardRiichiKanDoraIndicatorRevealedForKan,
  matchEngine: drawDiscardMatchEngine,
  getCompleteHandSizeForMelds(melds) {
    return getStandardKanCompleteHandSizeForMelds(NARROW_KAN_TEST_NORMAL_HAND_SIZE, melds);
  },
  getAgariCanonicalTileId: getStandardRiichiAgariCanonicalTileId,
  getAkaDoraHan: getZeroAkaDoraHan,
  getGameActionMeldTiles(action, candidateTiles, existingMelds, meldPreviewContext) {
    return getDrawDiscardGameActionMeldTiles(
      narrowKanTestDrawDiscardRuleset.tileset.catalog,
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
      narrowKanTestDrawDiscardRuleset.tileset.catalog,
      meld,
      meldOwnerOriginalSeat,
      viewerOriginalSeat,
    );
  },
  getCalledTileSlotIndexForSeatRelation(relation, meldTileCount) {
    return getStandardCalledTileSlotIndexForSeatRelation(relation, meldTileCount);
  },
};

export const narrowKanTestDrawDiscardDisplayName = 'Narrow kan test (man + honors, one kyoku)';

export const narrowKanTestGameRulesetRegistration = createGameRulesetRegistration({
  registryMember: RulesetRegistryMember.NarrowKanTestDemo,
  displayName: narrowKanTestDrawDiscardDisplayName,
  matchRuleset: narrowKanTestDrawDiscardRuleset,
});
