/** Minimal winning-shape checks via {@link ScoringTile} counts. */

import { MeldKind } from '@paifu/game-protocol';
import { isComplete } from './scoring/decompose.js';
import { defaultChiitoitsuMode, type ChiitoitsuModeId } from './scoring/chiitoitsu.js';
import { scoringTileCounts, representativeTileId } from './scoring/scoring-tile.js';
import { waits } from './scoring/decompose.js';
import type { ScoringShapePolicy } from './scoring-shape-policy.js';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';

export function isCompleteHand(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  meldCount: number,
  shape: ScoringShapePolicy,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  return isComplete(scoringTileCounts(catalog, concealed), meldCount, shape, chiitoitsuMode);
}

export function waitingTiles(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  meldCount: number,
  shape: ScoringShapePolicy,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): TileId[] {
  const baseCounts = scoringTileCounts(catalog, concealed);
  return waits(baseCounts, meldCount, shape, chiitoitsuMode).map((scoringTile) =>
    representativeTileId(catalog, scoringTile),
  );
}

export function canWinWith(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  melds: readonly { kind: MeldKind }[],
  winningTile: TileId,
  shape: ScoringShapePolicy,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  return isCompleteHand(catalog, [...concealed, winningTile], melds.length, shape, chiitoitsuMode);
}

export function tileMatchesNormalized(
  catalog: TileCatalog,
  first: TileId,
  second: TileId,
): boolean {
  return catalog.sameIdentity(first, second);
}
