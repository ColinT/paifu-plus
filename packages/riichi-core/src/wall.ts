import { buildRiichiTileMultiset, type TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';

export function buildRiichiTileset(
  catalog: TileCatalog,
  redFiveTileIds: readonly TileId[],
): TileId[] {
  const tileset = buildRiichiTileMultiset(catalog, redFiveTileIds);
  if (tileset.length !== 136) {
    throw new Error(`expected 136 tiles in standard riichi tileset, got ${tileset.length}`);
  }
  return tileset;
}

export function shuffleWall(wall: readonly TileId[], random: () => number): TileId[] {
  const next = wall.slice();
  for (let shuffleIndex = next.length - 1; shuffleIndex > 0; shuffleIndex--) {
    const swapIndex = Math.floor(random() * (shuffleIndex + 1));
    [next[shuffleIndex], next[swapIndex]] = [next[swapIndex], next[shuffleIndex]];
  }
  return next;
}

export function sortHand(catalog: TileCatalog, tiles: TileId[]): TileId[] {
  return tiles.slice().sort((left, right) => catalog.compare(left, right));
}

/** Draw `count` tiles from the live wall (front). Returns drawn tiles and remaining wall. */
export function drawFromWall(
  wall: readonly TileId[],
  count: number,
): { drawn: TileId[]; remaining: TileId[] } {
  if (count > wall.length) throw new Error('wall underflow');
  return { drawn: wall.slice(0, count), remaining: wall.slice(count) };
}
