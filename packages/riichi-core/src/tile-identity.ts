/** Scoring / decomposition identity (aka stripped). Not a physical tile variant. */

export enum Suit {
  Man = 'm',
  Pin = 'p',
  Sou = 's',
}

export enum Honor {
  East = 'east',
  South = 'south',
  West = 'west',
  North = 'north',
  Haku = 'haku',
  Hatsu = 'hatsu',
  Chun = 'chun',
}

/** One of the 34 suited ranks or honors (red vs plain is {@link TileVariant} on catalog tiles). */
export enum TileIdentity {
  M1 = 'riichi.m.1',
  M2 = 'riichi.m.2',
  M3 = 'riichi.m.3',
  M4 = 'riichi.m.4',
  M5 = 'riichi.m.5',
  M6 = 'riichi.m.6',
  M7 = 'riichi.m.7',
  M8 = 'riichi.m.8',
  M9 = 'riichi.m.9',
  P1 = 'riichi.p.1',
  P2 = 'riichi.p.2',
  P3 = 'riichi.p.3',
  P4 = 'riichi.p.4',
  P5 = 'riichi.p.5',
  P6 = 'riichi.p.6',
  P7 = 'riichi.p.7',
  P8 = 'riichi.p.8',
  P9 = 'riichi.p.9',
  S1 = 'riichi.s.1',
  S2 = 'riichi.s.2',
  S3 = 'riichi.s.3',
  S4 = 'riichi.s.4',
  S5 = 'riichi.s.5',
  S6 = 'riichi.s.6',
  S7 = 'riichi.s.7',
  S8 = 'riichi.s.8',
  S9 = 'riichi.s.9',
  East = 'riichi.z.east',
  South = 'riichi.z.south',
  West = 'riichi.z.west',
  North = 'riichi.z.north',
  Haku = 'riichi.z.haku',
  Hatsu = 'riichi.z.hatsu',
  Chun = 'riichi.z.chun',
}

export const TILE_IDENTITIES_ORDERED: readonly TileIdentity[] = [
  TileIdentity.M1,
  TileIdentity.M2,
  TileIdentity.M3,
  TileIdentity.M4,
  TileIdentity.M5,
  TileIdentity.M6,
  TileIdentity.M7,
  TileIdentity.M8,
  TileIdentity.M9,
  TileIdentity.P1,
  TileIdentity.P2,
  TileIdentity.P3,
  TileIdentity.P4,
  TileIdentity.P5,
  TileIdentity.P6,
  TileIdentity.P7,
  TileIdentity.P8,
  TileIdentity.P9,
  TileIdentity.S1,
  TileIdentity.S2,
  TileIdentity.S3,
  TileIdentity.S4,
  TileIdentity.S5,
  TileIdentity.S6,
  TileIdentity.S7,
  TileIdentity.S8,
  TileIdentity.S9,
  TileIdentity.East,
  TileIdentity.South,
  TileIdentity.West,
  TileIdentity.North,
  TileIdentity.Haku,
  TileIdentity.Hatsu,
  TileIdentity.Chun,
];

const HONOR_IDENTITY_INDEX = 27;

export function identity34(identity: TileIdentity): number {
  const index = TILE_IDENTITIES_ORDERED.indexOf(identity);
  if (index < 0) {
    throw new Error(`unknown tile identity: ${identity}`);
  }
  return index;
}

export function suitedIdentity(suit: Suit, rank: number): TileIdentity {
  if (rank < 1 || rank > 9) throw new Error(`${suit} rank out of range: ${rank}`);
  const candidate = `riichi.${suit}.${rank}` as TileIdentity;
  if (!TILE_IDENTITIES_ORDERED.includes(candidate)) {
    throw new Error(`invalid suited identity: ${candidate}`);
  }
  return candidate;
}

export function honorIdentity(honor: Honor): TileIdentity {
  const candidate = `riichi.z.${honor}` as TileIdentity;
  if (!TILE_IDENTITIES_ORDERED.includes(candidate)) {
    throw new Error(`invalid honor identity: ${candidate}`);
  }
  return candidate;
}

export function isHonorIdentity(identity: TileIdentity): boolean {
  return identity34(identity) >= HONOR_IDENTITY_INDEX;
}

export function isHonorIndex(tileIndex: number): boolean {
  return tileIndex >= HONOR_IDENTITY_INDEX;
}

export function isTerminal(identity: TileIdentity): boolean;
export function isTerminal(tileIndex: number): boolean;
export function isTerminal(tileOrIndex: TileIdentity | number): boolean {
  const index = typeof tileOrIndex === 'number' ? tileOrIndex : identity34(tileOrIndex);
  return !isHonorIndex(index) && (index % 9 === 0 || index % 9 === 8);
}

export function isTerminalOrHonor(identity: TileIdentity): boolean;
export function isTerminalOrHonor(tileIndex: number): boolean;
export function isTerminalOrHonor(tileOrIndex: TileIdentity | number): boolean {
  const index = typeof tileOrIndex === 'number' ? tileOrIndex : identity34(tileOrIndex);
  return isHonorIndex(index) || isTerminal(index);
}

export function suitOfIndex(tileIndex: number): number {
  return tileIndex < HONOR_IDENTITY_INDEX ? Math.floor(tileIndex / 9) : 3;
}

export function rankOf(tileIndex: number): number {
  return tileIndex < HONOR_IDENTITY_INDEX ? (tileIndex % 9) + 1 : 0;
}

export function canSequenceAtIndex(tileIndex: number): boolean {
  return tileIndex < HONOR_IDENTITY_INDEX && tileIndex % 9 <= 6;
}

export function identitiesEqual(left: TileIdentity, right: TileIdentity): boolean {
  return left === right;
}

/** @internal Dora math on legacy 34 indices. */
export function honorIdentityIndexBase(): number {
  return HONOR_IDENTITY_INDEX;
}
