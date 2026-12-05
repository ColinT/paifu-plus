/** Minimal winning-shape checks (34-index space via {@link TileCatalog}). */

import { MeldKind } from '@paifu/game-protocol';
import { isComplete } from './scoring/decompose.js';
import {
  ChiitoitsuMode,
  defaultChiitoitsuMode,
  type ChiitoitsuModeId,
} from './scoring/chiitoitsu.js';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';

export { MAN, PIN, SOU, HONOR } from './tile-identity.js';

function countsFromTiles(catalog: TileCatalog, tiles: readonly TileId[]): number[] {
  const tileCounts = new Array(34).fill(0);
  for (const tileId of tiles) tileCounts[catalog.identity34(tileId)]++;
  return tileCounts;
}

export function isCompleteHand(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  meldCount: number,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  return isComplete(countsFromTiles(catalog, concealed), meldCount, chiitoitsuMode);
}

export function waitingTiles(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  meldCount: number,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): TileId[] {
  const baseCounts = countsFromTiles(catalog, concealed);
  const waitTiles: TileId[] = [];
  for (let tileIndex = 0; tileIndex < 34; tileIndex++) {
    if (chiitoitsuMode === ChiitoitsuMode.Standard && baseCounts[tileIndex] >= 4) continue;
    const candidate = catalog.representativeForIdentity34(tileIndex);
    baseCounts[tileIndex]++;
    if (isCompleteHand(catalog, [...concealed, candidate], meldCount, chiitoitsuMode)) {
      waitTiles.push(candidate);
    }
    baseCounts[tileIndex]--;
  }
  return waitTiles;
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
