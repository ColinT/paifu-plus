import { ChiitoitsuMode } from '@paifu/riichi-core';
import type { ChiitoitsuModeId, PlayerState } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { AGARI_CANONICAL_TILE_IDS_IN_ORDER } from './agari-canonical-tile-id.js';
import { buildAgariTileCounts, isChiitoitsuAgariCounts } from './agari-tile-counts.js';
import { AgariInterpretationKind } from './agari-interpretation-kind.js';
import type {
  AgariInterpretation,
  SevenPairsAgariInterpretation,
  ThirteenOrphansAgariInterpretation,
} from './agari-interpretation.js';
import { KOKUSHI_AGARI_TILE_IDS } from './agari-tile-sets.js';
import { enumerateStandardAgariInterpretations } from './enumerate-standard-agari-interpretations.js';

function tryKokushiInterpretation(
  counts: Map<TileId, number>,
  hasOpenMelds: boolean,
): ThirteenOrphansAgariInterpretation | null {
  if (hasOpenMelds) {
    return null;
  }
  let pairTileId: TileId | null = null;
  for (const kokushiTileId of KOKUSHI_AGARI_TILE_IDS) {
    const count = counts.get(kokushiTileId) ?? 0;
    if (count === 0) {
      return null;
    }
    if (count === 2) {
      if (pairTileId !== null) {
        return null;
      }
      pairTileId = kokushiTileId;
    } else if (count !== 1) {
      return null;
    }
  }
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    if (KOKUSHI_AGARI_TILE_IDS.includes(canonicalTileId)) {
      continue;
    }
    if ((counts.get(canonicalTileId) ?? 0) !== 0) {
      return null;
    }
  }
  if (pairTileId === null) {
    return null;
  }
  return {
    kind: AgariInterpretationKind.ThirteenOrphans,
    pairTileId,
    kokushiTileIds: KOKUSHI_AGARI_TILE_IDS,
  };
}

function trySevenPairsInterpretation(
  counts: Map<TileId, number>,
  chiitoitsuMode: ChiitoitsuModeId,
  hasOpenMelds: boolean,
): SevenPairsAgariInterpretation | null {
  if (hasOpenMelds) {
    return null;
  }
  if (chiitoitsuMode !== ChiitoitsuMode.Standard) {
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
  };
}

/**
 * @param extraWinningTileId When the win is on a discard, the called tile may not be in concealed.
 */
export function getAgariInterpretations(
  player: PlayerState,
  extraWinningTileId: TileId | null,
  chiitoitsuMode: ChiitoitsuModeId,
): readonly AgariInterpretation[] {
  const counts = buildAgariTileCounts(player.concealedTileIds, extraWinningTileId);
  const hasOpenMelds = player.melds.length > 0;
  const interpretations: AgariInterpretation[] = [];

  const kokushi = tryKokushiInterpretation(counts, hasOpenMelds);
  if (kokushi !== null) {
    interpretations.push(kokushi);
  }

  const sevenPairs = trySevenPairsInterpretation(counts, chiitoitsuMode, hasOpenMelds);
  if (sevenPairs !== null) {
    interpretations.push(sevenPairs);
  }

  const standard = enumerateStandardAgariInterpretations(
    player.concealedTileIds,
    extraWinningTileId,
    player.melds,
  );
  interpretations.push(...standard);

  return interpretations;
}
