import { Honor, Suit } from './tile-identity.js';

/**
 * Stable physical tile token: catalog entries, wall multiset, and wire strings use these values.
 * Distinct from {@link TileIdentity} (scoring projection). Aka/red fives are their own tokens.
 */
export enum Tile {
  Man1 = 'riichi.m.1',
  Man2 = 'riichi.m.2',
  Man3 = 'riichi.m.3',
  Man4 = 'riichi.m.4',
  Man5 = 'riichi.m.5',
  Man6 = 'riichi.m.6',
  Man7 = 'riichi.m.7',
  Man8 = 'riichi.m.8',
  Man9 = 'riichi.m.9',
  Man5Red = 'riichi.m.5.red',
  Pin1 = 'riichi.p.1',
  Pin2 = 'riichi.p.2',
  Pin3 = 'riichi.p.3',
  Pin4 = 'riichi.p.4',
  Pin5 = 'riichi.p.5',
  Pin6 = 'riichi.p.6',
  Pin7 = 'riichi.p.7',
  Pin8 = 'riichi.p.8',
  Pin9 = 'riichi.p.9',
  Pin5Red = 'riichi.p.5.red',
  Sou1 = 'riichi.s.1',
  Sou2 = 'riichi.s.2',
  Sou3 = 'riichi.s.3',
  Sou4 = 'riichi.s.4',
  Sou5 = 'riichi.s.5',
  Sou6 = 'riichi.s.6',
  Sou7 = 'riichi.s.7',
  Sou8 = 'riichi.s.8',
  Sou9 = 'riichi.s.9',
  Sou5Red = 'riichi.s.5.red',
  East = 'riichi.z.east',
  South = 'riichi.z.south',
  West = 'riichi.z.west',
  North = 'riichi.z.north',
  Haku = 'riichi.z.haku',
  Hatsu = 'riichi.z.hatsu',
  Chun = 'riichi.z.chun',
}

const TILE_VALUES: ReadonlySet<string> = new Set(Object.values(Tile));

export function isTile(value: string): value is Tile {
  return TILE_VALUES.has(value);
}

export function parseTile(value: string): Tile {
  if (!isTile(value)) {
    throw new Error(`unknown tile token: ${value}`);
  }
  return value;
}

const SUITED_BY_SUIT_RANK: Record<Suit, Record<number, Tile>> = {
  [Suit.Man]: {
    1: Tile.Man1,
    2: Tile.Man2,
    3: Tile.Man3,
    4: Tile.Man4,
    5: Tile.Man5,
    6: Tile.Man6,
    7: Tile.Man7,
    8: Tile.Man8,
    9: Tile.Man9,
  },
  [Suit.Pin]: {
    1: Tile.Pin1,
    2: Tile.Pin2,
    3: Tile.Pin3,
    4: Tile.Pin4,
    5: Tile.Pin5,
    6: Tile.Pin6,
    7: Tile.Pin7,
    8: Tile.Pin8,
    9: Tile.Pin9,
  },
  [Suit.Sou]: {
    1: Tile.Sou1,
    2: Tile.Sou2,
    3: Tile.Sou3,
    4: Tile.Sou4,
    5: Tile.Sou5,
    6: Tile.Sou6,
    7: Tile.Sou7,
    8: Tile.Sou8,
    9: Tile.Sou9,
  },
};

const AKA_FIVE_BY_SUIT: Record<Suit, Tile> = {
  [Suit.Man]: Tile.Man5Red,
  [Suit.Pin]: Tile.Pin5Red,
  [Suit.Sou]: Tile.Sou5Red,
};

const HONOR_TILE: Record<Honor, Tile> = {
  [Honor.East]: Tile.East,
  [Honor.South]: Tile.South,
  [Honor.West]: Tile.West,
  [Honor.North]: Tile.North,
  [Honor.Haku]: Tile.Haku,
  [Honor.Hatsu]: Tile.Hatsu,
  [Honor.Chun]: Tile.Chun,
};

export function suitedTile(suit: Suit, rank: number): Tile {
  const tile = SUITED_BY_SUIT_RANK[suit][rank];
  if (!tile) throw new Error(`${suit} rank out of range: ${rank}`);
  return tile;
}

export function akaFiveTile(suit: Suit): Tile {
  return AKA_FIVE_BY_SUIT[suit];
}

export function honorTile(honor: Honor): Tile {
  return HONOR_TILE[honor];
}

export function isAkaTile(tile: Tile): boolean {
  return tile === Tile.Man5Red || tile === Tile.Pin5Red || tile === Tile.Sou5Red;
}

/** Plain suited fives for the 34-type yonma catalog (no red rows). */
export const STANDARD_RIICHI_34_TILES: readonly Tile[] = [
  ...Object.values(SUITED_BY_SUIT_RANK[Suit.Man]),
  ...Object.values(SUITED_BY_SUIT_RANK[Suit.Pin]),
  ...Object.values(SUITED_BY_SUIT_RANK[Suit.Sou]),
  ...Object.values(HONOR_TILE),
];
