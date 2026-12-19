import { ChiitoitsuMode } from '@paifu/riichi-core';
import type { ChiitoitsuModeId, PlayerState } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { AGARI_CANONICAL_TILE_IDS_IN_ORDER } from './agari-canonical-tile-id.js';
import {
  buildAgariTileCountsForWin,
  getKokushiPairTileIdForAgariCounts,
  isChiitoitsuAgariCounts,
} from './agari-tile-counts.js';
import type { AgariWinParams } from './agari-win-params.js';
import { AgariInterpretationKind } from './agari-interpretation-kind.js';
import type {
  AgariInterpretation,
  SevenPairsAgariInterpretation,
  ThirteenOrphansAgariInterpretation,
} from './agari-interpretation.js';
import { KOKUSHI_AGARI_TILE_IDS } from './agari-tile-sets.js';
import { getAgariHandTileIdsForPlayer } from './get-agari-hand-tile-ids.js';
import { getStandardAgariInterpretations } from './get-standard-agari-interpretations.js';

function tryKokushiInterpretation(
  counts: Map<TileId, number>,
  hasOpenMelds: boolean,
  agariHandTileIds: readonly TileId[],
): ThirteenOrphansAgariInterpretation | null {
  if (hasOpenMelds) {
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
  counts: Map<TileId, number>,
  chiitoitsuMode: ChiitoitsuModeId,
  hasOpenMelds: boolean,
  agariHandTileIds: readonly TileId[],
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
    agariHandTileIds,
  };
}

export function getAgariInterpretations(
  player: PlayerState,
  winParams: AgariWinParams,
  chiitoitsuMode: ChiitoitsuModeId,
): readonly AgariInterpretation[] {
  const counts = buildAgariTileCountsForWin(player.concealedTileIds, winParams);
  const hasOpenMelds = player.melds.length > 0;
  const agariHandTileIds = getAgariHandTileIdsForPlayer(
    player.concealedTileIds,
    player.melds,
    winParams,
  );
  const interpretations: AgariInterpretation[] = [];

  const kokushi = tryKokushiInterpretation(counts, hasOpenMelds, agariHandTileIds);
  if (kokushi !== null) {
    interpretations.push(kokushi);
  }

  const sevenPairs = trySevenPairsInterpretation(
    counts,
    chiitoitsuMode,
    hasOpenMelds,
    agariHandTileIds,
  );
  if (sevenPairs !== null) {
    interpretations.push(sevenPairs);
  }

  const standard = getStandardAgariInterpretations(
    player.concealedTileIds,
    winParams,
    player.melds,
    agariHandTileIds,
  );
  interpretations.push(...standard);

  return interpretations;
}
