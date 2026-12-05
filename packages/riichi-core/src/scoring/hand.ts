/**
 * Hand representation for scoring (34-index space via {@link TileCatalog}).
 */

import type { DoraSchemeId } from '../dora.js';
import { doraIdentity34FromIndicator } from '../dora.js';
import type { TileCatalog } from '../tile-catalog.js';
import type { TileId } from '../tile-definition.js';
import {
  HONOR,
  MAN,
  PIN,
  SOU,
  canSequenceAtIndex,
  isHonorIndex,
  isTerminal,
  isTerminalOrHonor,
  rankOf,
  suitOfIndex,
} from '../tile-identity.js';

export { HONOR, MAN, PIN, SOU, isTerminal, isTerminalOrHonor, rankOf };

export function isHonor(tileIndex: number): boolean {
  return isHonorIndex(tileIndex);
}

export function suitOf(tileIndex: number): number {
  return suitOfIndex(tileIndex);
}

export function canSequence(tileIndex: number): boolean {
  return canSequenceAtIndex(tileIndex);
}

export function toIndex(catalog: TileCatalog, tileId: TileId): number {
  return catalog.identity34(tileId);
}

export function counts(catalog: TileCatalog, tiles: readonly TileId[]): number[] {
  const tileCounts = new Array(34).fill(0);
  for (const tileId of tiles) tileCounts[catalog.identity34(tileId)]++;
  return tileCounts;
}

export function akaCount(catalog: TileCatalog, tiles: readonly TileId[]): number {
  return tiles.filter((tileId) => catalog.countsAsAkaDora(tileId)).length;
}

export function doraFromIndicator(
  catalog: TileCatalog,
  indicator: TileId,
  scheme: DoraSchemeId,
): number {
  return doraIdentity34FromIndicator(catalog.definition(indicator).identity, scheme);
}
