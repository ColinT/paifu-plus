import type { PlayerState } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { AGARI_CANONICAL_TILE_IDS_IN_ORDER } from './agari-canonical-tile-id.js';
import {
  buildAgariTileCountsForContext,
  getKokushiPairTileIdForAgariCounts,
  isChiitoitsuAgariCounts,
} from './agari-tile-counts.js';
import { AgariInterpretationKind } from './agari-interpretation-kind.js';
import type {
  AgariInterpretation,
  SevenPairsAgariInterpretation,
  ThirteenOrphansAgariInterpretation,
} from './agari-interpretation.js';
import { KOKUSHI_AGARI_TILE_IDS } from './agari-tile-sets.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { getAgariHandTileIdsForContext } from './get-agari-hand-tile-ids.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { isChiitoitsuSevenPairsAgariEnabledForDrawDiscardRuleset } from './is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { getStandardAgariInterpretations } from './get-standard-agari-interpretations.js';

function tryKokushiInterpretation(
  counts: Map<TileId, number>,
  isOpenMeldsPresent: boolean,
  agariHandTileIds: readonly TileId[],
): ThirteenOrphansAgariInterpretation | null {
  if (isOpenMeldsPresent) {
    return null;
  }
  const pairTileId = getKokushiPairTileIdForAgariCounts(counts);
  if (pairTileId === null) {
    return null;
  }
  return {
    kind: AgariInterpretationKind.ThirteenOrphans,
    pairTileId,
    kokushiTileIds: KOKUSHI_AGARI_TILE_IDS,
    agariHandTileIds,
  };
}

function trySevenPairsInterpretation(
  ruleset: DrawDiscardRuleset,
  counts: Map<TileId, number>,
  isOpenMeldsPresent: boolean,
  agariHandTileIds: readonly TileId[],
): SevenPairsAgariInterpretation | null {
  if (isOpenMeldsPresent) {
    return null;
  }
  if (!isChiitoitsuSevenPairsAgariEnabledForDrawDiscardRuleset(ruleset)) {
    return null;
  }
  if (!isChiitoitsuAgariCounts(counts)) {
    return null;
  }
  const pairTileIds: TileId[] = [];
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const count = counts.get(canonicalTileId) ?? 0;
    if (count === 2) {
      pairTileIds.push(canonicalTileId);
    }
  }
  return {
    kind: AgariInterpretationKind.SevenPairs,
    pairTileIds,
    agariHandTileIds,
  };
}

export function getAgariInterpretations(
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): readonly AgariInterpretation[] {
  const player: PlayerState = context.player;
  const counts = buildAgariTileCountsForContext(context, ruleset);
  const isOpenMeldsPresent = player.melds.length > 0;
  const agariHandTileIds = getAgariHandTileIdsForContext(context);
  const interpretations: AgariInterpretation[] = [];

  const kokushi = tryKokushiInterpretation(counts, isOpenMeldsPresent, agariHandTileIds);
  if (kokushi !== null) {
    interpretations.push(kokushi);
  }

  const sevenPairs = trySevenPairsInterpretation(
    ruleset,
    counts,
    isOpenMeldsPresent,
    agariHandTileIds,
  );
  if (sevenPairs !== null) {
    interpretations.push(sevenPairs);
  }

  const standard = getStandardAgariInterpretations(ruleset, context, agariHandTileIds);
  interpretations.push(...standard);

  return interpretations;
}
