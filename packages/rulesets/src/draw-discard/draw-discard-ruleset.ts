import { ExhaustiveDrawDeclarationMode, RiichiInPlayDiscardMode } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import {
  ChiitoitsuMode,
  defaultChiitoitsuMode,
  getStandardCalledTileSlotIndexForSeatRelation,
  getStandardKanCompleteHandSizeForMelds,
  type ChiitoitsuModeId,
  type MatchRuleset,
} from '@paifu/riichi-core';
import { createGameRulesetRegistration } from '../game-ruleset-registration.js';
import { RulesetRegistryMember } from '../ruleset-registry-member.js';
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
import type { AgariYakuDefinition } from './yaku/agari-yaku-definition.js';
import {
  DRAW_DISCARD_CHI_SEQUENCE_TRIPLES,
  type DrawDiscardChiSequenceTriple,
} from './draw-discard-chi-sequence-triple.js';
import { DrawDiscardMatchLength } from './draw-discard-match-length.js';
import { isDrawDiscardRuleset } from './is-draw-discard-ruleset.js';
import { getLadderYonmaAkaDoraHan } from './scoring/get-ladder-yonma-aka-dora-han.js';
import { ladderYonmaDrawDiscardTileset } from './yonma-ladder-catalog.js';

export const drawDiscardDemoRulesetWireId = 'draw-discard-demo' as const;

const DRAW_DISCARD_DEMO_NORMAL_HAND_SIZE = 14;
const DRAW_DISCARD_DEMO_CPU_MOVE_DELAY_MILLISECONDS = 2_000;

export type DrawDiscardRuleset = MatchRuleset & {
  readonly matchLength: DrawDiscardMatchLength;
  readonly chiitoitsuMode: ChiitoitsuModeId;
  readonly kokushiMusouTileIds: readonly TileId[];
  readonly chiSequences: readonly DrawDiscardChiSequenceTriple[];
  readonly agariYakuDefinitions: readonly AgariYakuDefinition[];
};

/** One-kyoku draw/discard with chi, pon, and table-scored tsumo / ron wins. */
export const drawDiscardDemoRuleset: DrawDiscardRuleset = {
  id: drawDiscardDemoRulesetWireId,
  tileset: ladderYonmaDrawDiscardTileset(),
  seatCount: 4,
  normalHandSize: DRAW_DISCARD_DEMO_NORMAL_HAND_SIZE,
  diceCount: 2,
  startingScore: 25_000,
  exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
  riichiInPlayDiscardMode: RiichiInPlayDiscardMode.AutomaticTsumogiri,
  openCallPolicy: LADDER_YONMA_OPEN_CALL_POLICY,
  cpuMoveDelayMilliseconds: DRAW_DISCARD_DEMO_CPU_MOVE_DELAY_MILLISECONDS,
  wallPolicy: DRAW_DISCARD_DEMO_WALL_POLICY,
  isKanDoraIndicatorRevealedForKan: isStandardRiichiKanDoraIndicatorRevealedForKan,
  matchEngine: drawDiscardMatchEngine,
  matchLength: DrawDiscardMatchLength.OneKyoku,
  chiitoitsuMode: ChiitoitsuMode.Standard,
  kokushiMusouTileIds: KOKUSHI_AGARI_TILE_IDS,
  getAgariCanonicalTileId: getStandardRiichiAgariCanonicalTileId,
  getAkaDoraHan: getLadderYonmaAkaDoraHan,
  chiSequences: DRAW_DISCARD_CHI_SEQUENCE_TRIPLES,
  agariYakuDefinitions: DRAW_DISCARD_AGARI_YAKU_DEFINITIONS,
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

export const drawDiscardDemoGameRulesetRegistration = createGameRulesetRegistration({
  registryMember: RulesetRegistryMember.DrawDiscardDemo,
  displayName: drawDiscardDemoDisplayName,
  matchRuleset: drawDiscardDemoRuleset,
});

/** Kyoku snapshot field — sourced from {@link DrawDiscardRuleset} when the match uses one. */
export function getChiitoitsuModeForMatchRuleset(ruleset: MatchRuleset): ChiitoitsuModeId {
  if (isDrawDiscardRuleset(ruleset)) {
    return ruleset.chiitoitsuMode;
  }
  return defaultChiitoitsuMode();
}
