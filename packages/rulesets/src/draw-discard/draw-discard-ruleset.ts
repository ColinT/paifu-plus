import { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import {
  getStandardCalledTileSlotIndexForSeatRelation,
  getStandardKanCompleteHandSizeForMelds,
  type MatchRuleset,
} from '@paifu/riichi-core';
import { RulesetId } from '../ruleset-id.js';
import { getDrawDiscardGameActionMeldTiles } from './draw-discard-game-action-meld-tiles.js';
import { getDrawDiscardSnapshotMeldForViewer } from './draw-discard-snapshot-meld.js';
import { drawDiscardMatchEngine } from './draw-discard-match-engine.js';
import { LADDER_YONMA_OPEN_CALL_POLICY } from './draw-discard-open-call-policy.js';
import {
  DRAW_DISCARD_DEMO_WALL_POLICY,
  isStandardRiichiKanDoraIndicatorRevealedForKan,
} from './draw-discard-ruleset-wall-policy.js';
import { ladderYonmaDrawDiscardTileset } from './yonma-ladder-catalog.js';

const DRAW_DISCARD_DEMO_NORMAL_HAND_SIZE = 14;
const DRAW_DISCARD_DEMO_CPU_MOVE_DELAY_MILLISECONDS = 2_000;

/** One-kyoku draw/discard with chi, pon, and fixed-payment tsumo / ron wins (no riichi scoring yet). */
export const drawDiscardDemoRuleset: MatchRuleset = {
  id: RulesetId.DrawDiscardDemo,
  tileset: ladderYonmaDrawDiscardTileset(),
  seatCount: 4,
  normalHandSize: DRAW_DISCARD_DEMO_NORMAL_HAND_SIZE,
  diceCount: 2,
  startingScore: 25_000,
  exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
  openCallPolicy: LADDER_YONMA_OPEN_CALL_POLICY,
  cpuMoveDelayMilliseconds: DRAW_DISCARD_DEMO_CPU_MOVE_DELAY_MILLISECONDS,
  wallPolicy: DRAW_DISCARD_DEMO_WALL_POLICY,
  isKanDoraIndicatorRevealedForKan: isStandardRiichiKanDoraIndicatorRevealedForKan,
  matchEngine: drawDiscardMatchEngine,
  getCompleteHandSizeForMelds(melds) {
    return getStandardKanCompleteHandSizeForMelds(DRAW_DISCARD_DEMO_NORMAL_HAND_SIZE, melds);
  },
  getGameActionMeldTiles(action, candidateTiles, existingMelds, meldPreviewContext) {
    return getDrawDiscardGameActionMeldTiles(
      drawDiscardDemoRuleset.tileset.catalog,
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
      drawDiscardDemoRuleset.tileset.catalog,
      meld,
      meldOwnerOriginalSeat,
      viewerOriginalSeat,
    );
  },
  getCalledTileSlotIndexForSeatRelation(relation, meldTileCount) {
    return getStandardCalledTileSlotIndexForSeatRelation(relation, meldTileCount);
  },
};

export const drawDiscardDemoDisplayName = 'Draw/discard demo (one kyoku)';
