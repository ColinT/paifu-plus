/** Minimal winning-shape checks via {@link ScoringTile} counts. */

import { MeldKind } from '@paifu/game-protocol';
import { isComplete } from './scoring/decompose.js';
import {
  ChiitoitsuMode,
  defaultChiitoitsuMode,
  type ChiitoitsuModeId,
} from './scoring/chiitoitsu.js';
import { scoringTileCounts, representativeTileId } from './scoring/scoring-tile.js';
import { waits } from './scoring/decompose.js';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';

export function isCompleteHand(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  meldCount: number,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  return isComplete(scoringTileCounts(catalog, concealed), meldCount, chiitoitsuMode);
}

export function waitingTiles(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  meldCount: number,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): TileId[] {
  const baseCounts = scoringTileCounts(catalog, concealed);
  return waits(baseCounts, meldCount, chiitoitsuMode).map((scoringTile) =>
    representativeTileId(catalog, scoringTile),
  );
}

export function canWinWith(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  melds: readonly { kind: MeldKind }[],
  winningTile: TileId,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  return isCompleteHand(catalog, [...concealed, winningTile], melds.length, chiitoitsuMode);
}

export function tileMatchesNormalized(
  catalog: TileCatalog,
  first: TileId,
  second: TileId,
): boolean {
  return catalog.sameIdentity(first, second);
}
