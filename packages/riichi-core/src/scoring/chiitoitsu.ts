/** How seven-pair hands are recognized (ruleset-specific). */

import {
  getScoringTileCount,
  SCORING_TILES_ORDERED,
  type ScoringTileCounts,
} from './scoring-tile.js';

export const ChiitoitsuMode = {
  /** Exactly seven pairs; only tile counts of 2 (standard riichi). */
  Standard: 'standard',
  /** Kansai: a count of 4 on one type counts as two pairs. */
  Kansai: 'kansai',
} as const;

export type ChiitoitsuModeId = (typeof ChiitoitsuMode)[keyof typeof ChiitoitsuMode];

export function defaultChiitoitsuMode(): ChiitoitsuModeId {
  return ChiitoitsuMode.Standard;
}

export function isChiitoitsu(counts: ScoringTileCounts, mode: ChiitoitsuModeId): boolean {
  let pairCount = 0;
  for (const tile of SCORING_TILES_ORDERED) {
    const count = getScoringTileCount(counts, tile);
    if (count === 0) continue;
    if (mode === ChiitoitsuMode.Kansai && count === 4) {
      pairCount += 2;
      continue;
    }
    if (count === 2) pairCount++;
    else return false;
  }
  return pairCount === 7;
}
