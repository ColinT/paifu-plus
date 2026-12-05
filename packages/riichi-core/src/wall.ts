import { compareTiles, normalizeTile, tile, type TileCode } from './tiles.js';

/** Four identical copies of each identity tile (unordered multiset). */
export function buildTilesetMultiset(identityTiles: readonly TileCode[]): TileCode[] {
  const tileset: TileCode[] = [];
  for (const identity of identityTiles) {
    for (let copy = 0; copy < 4; copy++) {
      tileset.push(identity);
    }
  }
  return tileset;
}

/** Replace plain five copies with red fives (aka dora) per ruleset. */
export function substituteRedFivesInTileset(
  tileset: readonly TileCode[],
  redFiveTiles: readonly TileCode[],
): TileCode[] {
  const next = tileset.slice();
  for (const redTile of redFiveTiles) {
    const plain = normalizeTile(redTile);
    const swapIndex = next.findIndex((tileCode) => tileCode === plain);
    if (swapIndex < 0) {
      throw new Error(`tileset missing plain tile ${plain} for red ${redTile}`);
    }
    next[swapIndex] = redTile;
  }
  return next;
}

/** Standard Japanese four-player riichi identities (34 types) before red substitution. */
export function standardRiichiIdentityTiles(): TileCode[] {
  const identities: TileCode[] = [];
  for (const suit of ['m', 'p', 's'] as const) {
    for (let rank = 1; rank <= 9; rank++) {
      identities.push(tile(suit, rank));
    }
  }
  for (let rank = 1; rank <= 7; rank++) {
    identities.push(tile('z', rank));
  }
  return identities;
}

/** Standard 136-tile riichi multiset with ruleset-specific red fives (pre-shuffle). */
export function buildRiichiTileset(redFiveTiles: readonly TileCode[]): TileCode[] {
  const tileset = buildTilesetMultiset(standardRiichiIdentityTiles());
  if (tileset.length !== 136) {
    throw new Error(`expected 136 tiles in standard riichi tileset, got ${tileset.length}`);
  }
  return substituteRedFivesInTileset(tileset, redFiveTiles);
}

export function shuffleWall(wall: readonly TileCode[], random: () => number): TileCode[] {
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
