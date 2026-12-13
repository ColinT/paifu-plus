import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from '@paifu/tiles';

export function shuffleWall(wallTileIds: readonly TileId[], random: () => number): TileId[] {
  const next = wallTileIds.slice();
  for (let shuffleIndex = next.length - 1; shuffleIndex > 0; shuffleIndex--) {
    const swapIndex = Math.floor(random() * (shuffleIndex + 1));
    [next[shuffleIndex], next[swapIndex]] = [next[swapIndex], next[shuffleIndex]];
  }
  return next;
}

/**
 * The live wall a kyoku draws from, plus the bookkeeping a kan replacement draw needs. This
 * ruleset has no separate dead wall (see `draw-discard-wall.ts`'s "one live wall only") — kan
 * replacement tiles are drawn from the back of this same wall — so `replacementDrawCount` lives
 * on the wall itself rather than being re-derived elsewhere (e.g. by counting kan melds across
 * every seat), the same way a physical wall's own state determines which tile is next.
 */
export type Wall = {
  readonly liveTileIds: readonly TileId[];
  /** Replacement (rinshan) tiles already drawn from the back this kyoku — see {@link drawReplacementTileFromWallBack}. */
  readonly replacementDrawCount: number;
};

export function createWall(liveTileIds: readonly TileId[]): Wall {
  return { liveTileIds, replacementDrawCount: 0 };
}

/**
 * Sorts concealed tiles by catalog order. With {@link separatedDrawTileId}, only
 * `concealedBodyTileIds` is sorted and the draw (tsumo) tile is placed after — the usual
 * full-hand layout.
 */
export function sortHand(
  catalog: TileCatalog,
  concealedBodyTileIds: readonly TileId[],
  separatedDrawTileId?: TileId,
): TileId[] {
  const sortedBody = concealedBodyTileIds
    .slice()
    .sort((left, right) => catalog.compare(left, right));
  if (separatedDrawTileId === undefined) {
    return sortedBody;
  }
  return [...sortedBody, separatedDrawTileId];
}

/** Draw `count` tiles from the front of the live wall. Returns drawn tiles and the updated wall. */
export function drawFromWall(wall: Wall, count: number): { drawn: TileId[]; wall: Wall } {
  if (count > wall.liveTileIds.length) throw new Error('wall underflow');
  return {
    drawn: wall.liveTileIds.slice(0, count),
    wall: { ...wall, liveTileIds: wall.liveTileIds.slice(count) },
  };
}

/**
 * Draws a kan's replacement tile from the back of the live wall. Tiles are physically stacked
 * two-per-stack, drawn top tile first; the back of the wall is consumed the same way, stack by
 * stack from the tail, top tile of each stack before its bottom tile. With `replacementDrawCount`
 * tiles already taken from the back, an even count means the current tail stack is still whole
 * (take its top tile, the second-to-last array entry); an odd count means the top tile of that
 * stack was already taken (take the dangling bottom tile, now the last array entry).
 */
export function drawReplacementTileFromWallBack(wall: Wall): { drawn: TileId; wall: Wall } {
  if (wall.liveTileIds.length === 0) {
    throw new Error('wall underflow for kan replacement draw');
  }
  const takeTopOfTailStack = wall.replacementDrawCount % 2 === 0;
  const removalIndex = Math.max(0, wall.liveTileIds.length - (takeTopOfTailStack ? 2 : 1));
  const drawn = wall.liveTileIds[removalIndex]!;
  const remaining = [
    ...wall.liveTileIds.slice(0, removalIndex),
    ...wall.liveTileIds.slice(removalIndex + 1),
  ];
  return {
    drawn,
    wall: { liveTileIds: remaining, replacementDrawCount: wall.replacementDrawCount + 1 },
  };
}
