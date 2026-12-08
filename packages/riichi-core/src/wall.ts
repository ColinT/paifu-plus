import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from '@paifu/tiles';

export function shuffleWall(wall: readonly TileId[], random: () => number): TileId[] {
  const next = wall.slice();
  for (let shuffleIndex = next.length - 1; shuffleIndex > 0; shuffleIndex--) {
    const swapIndex = Math.floor(random() * (shuffleIndex + 1));
    [next[shuffleIndex], next[swapIndex]] = [next[swapIndex], next[shuffleIndex]];
  }
  return next;
}

/**
 * Sorts concealed tiles by catalog order. With {@link separatedDrawTile}, only `concealedBody` is
 * sorted and the draw (tsumo) tile is placed after — the usual full-hand layout.
 */
export function sortHand(
  catalog: TileCatalog,
  concealedBody: readonly TileId[],
  separatedDrawTile?: TileId,
): TileId[] {
  const sortedBody = concealedBody.slice().sort((left, right) => catalog.compare(left, right));
  if (separatedDrawTile === undefined) {
    return sortedBody;
  }
  return [...sortedBody, separatedDrawTile];
}

/** Draw `count` tiles from the live wall (front). Returns drawn tiles and remaining wall. */
export function drawFromWall(
  wall: readonly TileId[],
  count: number,
): { drawn: TileId[]; remaining: TileId[] } {
  if (count > wall.length) throw new Error('wall underflow');
  return { drawn: wall.slice(0, count), remaining: wall.slice(count) };
}
