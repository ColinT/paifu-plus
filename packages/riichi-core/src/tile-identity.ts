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

export const WIND_TILE_IDENTITIES: ReadonlySet<TileIdentity> = new Set([
  TileIdentity.East,
  TileIdentity.South,
  TileIdentity.West,
  TileIdentity.North,
]);

export const DRAGON_TILE_IDENTITIES: ReadonlySet<TileIdentity> = new Set([
  TileIdentity.Haku,
  TileIdentity.Hatsu,
  TileIdentity.Chun,
]);

export const HONOR_TILE_IDENTITIES: ReadonlySet<TileIdentity> = new Set([
  ...WIND_TILE_IDENTITIES,
  ...DRAGON_TILE_IDENTITIES,
]);

export const TERMINAL_TILE_IDENTITIES: ReadonlySet<TileIdentity> = new Set([
  TileIdentity.M1,
  TileIdentity.M9,
  TileIdentity.P1,
  TileIdentity.P9,
  TileIdentity.S1,
  TileIdentity.S9,
]);

const WIND_DORA_SUCCESSOR = {
  [TileIdentity.East]: TileIdentity.South,
  [TileIdentity.South]: TileIdentity.West,
  [TileIdentity.West]: TileIdentity.North,
  [TileIdentity.North]: TileIdentity.East,
};

const DRAGON_DORA_SUCCESSOR = {
  [TileIdentity.Haku]: TileIdentity.Hatsu,
  [TileIdentity.Hatsu]: TileIdentity.Chun,
  [TileIdentity.Chun]: TileIdentity.Haku,
};

export function suitedIdentity(suit: Suit, rank: number): TileIdentity {
  if (rank < 1 || rank > 9) throw new Error(`${suit} rank out of range: ${rank}`);
  const candidate = `riichi.${suit}.${rank}` as TileIdentity;
  if (!TILE_IDENTITIES_ORDERED.includes(candidate)) {
    throw new Error(`invalid suited identity: ${candidate}`);
  }
  return candidate;
}

function buildSuitedDoraSuccessors(): Readonly<Record<TileIdentity, TileIdentity>> {
  const map = {} as Record<TileIdentity, TileIdentity>;
  for (const suit of [Suit.Man, Suit.Pin, Suit.Sou]) {
    for (let rank = 1; rank <= 9; rank++) {
      const current = suitedIdentity(suit, rank);
      const nextRank = rank === 9 ? 1 : rank + 1;
      map[current] = suitedIdentity(suit, nextRank);
    }
  }
  return map;
}

const SUITED_DORA_SUCCESSOR = buildSuitedDoraSuccessors();

const SUITED_IDENTITY_META: ReadonlyMap<
  TileIdentity,
  { readonly suit: Suit; readonly rank: number }
> = (() => {
  const map = new Map<TileIdentity, { suit: Suit; rank: number }>();
  for (const suit of [Suit.Man, Suit.Pin, Suit.Sou]) {
    for (let rank = 1; rank <= 9; rank++) {
      map.set(suitedIdentity(suit, rank), { suit, rank });
    }
  }
  return map;
})();

/** Yonma standard: indicator → next identity in suit/wind/dragon cycle. */
export function fourPlayerStandardDoraSuccessor(indicator: TileIdentity): TileIdentity {
  if (WIND_TILE_IDENTITIES.has(indicator)) {
    return WIND_DORA_SUCCESSOR[indicator as keyof typeof WIND_DORA_SUCCESSOR];
  }
  if (DRAGON_TILE_IDENTITIES.has(indicator)) {
    return DRAGON_DORA_SUCCESSOR[indicator as keyof typeof DRAGON_DORA_SUCCESSOR];
  }
  return SUITED_DORA_SUCCESSOR[indicator];
}

export function honorIdentity(honor: Honor): TileIdentity {
  const candidate = `riichi.z.${honor}` as TileIdentity;
  if (!TILE_IDENTITIES_ORDERED.includes(candidate)) {
    throw new Error(`invalid honor identity: ${candidate}`);
  }
  return candidate;
}

export function isHonorIdentity(identity: TileIdentity): boolean {
  return HONOR_TILE_IDENTITIES.has(identity);
}

export function isTerminalIdentity(identity: TileIdentity): boolean {
  return TERMINAL_TILE_IDENTITIES.has(identity);
}

export function isTerminalOrHonorIdentity(identity: TileIdentity): boolean {
  return isHonorIdentity(identity) || isTerminalIdentity(identity);
}

/** Suited man/pin/sou of a scoring identity; `null` for honors (and any non-suited identity). */
export function suitedSuitOfIdentity(identity: TileIdentity): Suit | null {
  return SUITED_IDENTITY_META.get(identity)?.suit ?? null;
}

/** Rank 1–9 for a suited scoring identity; `null` for honors. */
export function suitedRankOfIdentity(identity: TileIdentity): number | null {
  return SUITED_IDENTITY_META.get(identity)?.rank ?? null;
}

/** Lowest tile in a sequence meld (ranks 1–7 only). */
export function canSequenceAnchorIdentity(identity: TileIdentity): boolean {
  const rank = suitedRankOfIdentity(identity);
  return rank !== null && rank <= 7;
}

export function identitiesEqual(left: TileIdentity, right: TileIdentity): boolean {
  return left === right;
}

export function compareTileIdentities(left: TileIdentity, right: TileIdentity): number {
  const leftOrder = TILE_IDENTITIES_ORDERED.indexOf(left);
  const rightOrder = TILE_IDENTITIES_ORDERED.indexOf(right);
  if (leftOrder < 0 || rightOrder < 0) {
    throw new Error(`unknown tile identity in compare: ${left} vs ${right}`);
  }
  return leftOrder - rightOrder;
}
