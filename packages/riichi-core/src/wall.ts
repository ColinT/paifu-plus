import { compareTiles, tile, type TileCode } from './tiles.js';

/** Build a full 136-tile wall (four copies of each suit tile + four copies of each honor). */
export function buildStandardWall(): TileCode[] {
  const wall: TileCode[] = [];
  for (const suit of ['m', 'p', 's'] as const) {
    for (let rank = 1; rank <= 9; rank++) {
      const code = tile(suit, rank);
      for (let copy = 0; copy < 4; copy++) wall.push(code);
    }
  }
  for (let rank = 1; rank <= 7; rank++) {
    const code = tile('z', rank);
    for (let copy = 0; copy < 4; copy++) wall.push(code);
  }
  if (wall.length !== 136) throw new Error(`expected 136 tiles, got ${wall.length}`);
  return wall;
}

/** Insert exactly one red five per number suit (Mahjong Soul / standard aka). */
export function injectRedFives(wall: TileCode[], redFives: readonly TileCode[]): TileCode[] {
  const next = wall.slice();
  for (const red of redFives) {
    const plain = red === 51 ? 15 : red === 52 ? 25 : red === 53 ? 35 : null;
    if (plain === null) continue;
    const swapIndex = next.findIndex((wallTile) => wallTile === plain);
    if (swapIndex >= 0) next[swapIndex] = red;
  }
  return next;
}

export function shuffleWall(wall: TileCode[], random: () => number): TileCode[] {
  const next = wall.slice();
  for (let shuffleIndex = next.length - 1; shuffleIndex > 0; shuffleIndex--) {
    const swapIndex = Math.floor(random() * (shuffleIndex + 1));
    [next[shuffleIndex], next[swapIndex]] = [next[swapIndex], next[shuffleIndex]];
  }
  return next;
}

export function sortHand(tiles: TileCode[]): TileCode[] {
  return tiles.slice().sort(compareTiles);
}

/** Draw `count` tiles from the live wall (front). Returns drawn tiles and remaining wall. */
export function drawFromWall(
  wall: readonly TileCode[],
  count: number,
): { drawn: TileCode[]; remaining: TileCode[] } {
  if (count > wall.length) throw new Error('wall underflow');
  return { drawn: wall.slice(0, count), remaining: wall.slice(count) };
}
