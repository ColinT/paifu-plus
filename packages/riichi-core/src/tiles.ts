/**
 * Tenhou-style tile codes (shared with paifu-plus / tenhou.net logs).
 */

export type Suit = 'm' | 'p' | 's' | 'z';
export type TileCode = number;

const SUIT_BASE: Record<Exclude<Suit, 'z'>, number> = { m: 10, p: 20, s: 30 };
const RED_CODE: Record<Exclude<Suit, 'z'>, number> = { m: 51, p: 52, s: 53 };

export function tile(suit: Suit, rank: number, red = false): TileCode {
  if (suit === 'z') {
    if (rank < 1 || rank > 7) throw new Error(`honor rank out of range: ${rank}`);
    return 40 + rank;
  }
  if (rank < 1 || rank > 9) throw new Error(`${suit} rank out of range: ${rank}`);
  if (red) {
    if (rank !== 5) throw new Error(`red tile must be a 5, got ${rank}${suit}`);
    return RED_CODE[suit];
  }
  return SUIT_BASE[suit] + rank;
}

export function isRedFive(tileCode: TileCode): boolean {
  return tileCode === 51 || tileCode === 52 || tileCode === 53;
}

/** Strip aka markers to plain tile code (51 to 15, +100 to plain). */
export function normalizeTile(tileCode: TileCode): TileCode {
  if (tileCode >= 100) return tileCode - 100;
  switch (tileCode) {
    case 51:
      return 15;
    case 52:
      return 25;
    case 53:
      return 35;
    default:
      return tileCode;
  }
}

export function compareTiles(first: TileCode, second: TileCode): number {
  return normalizeTile(first) - normalizeTile(second) || first - second;
}

export function indicatorToDora(indicator: TileCode): TileCode {
  const normalized = normalizeTile(indicator);
  if (normalized >= 41 && normalized <= 44) return normalized === 44 ? 41 : normalized + 1;
  if (normalized >= 45 && normalized <= 47) return normalized === 47 ? 45 : normalized + 1;
  const base = Math.floor(normalized / 10) * 10;
  const rank = normalized % 10;
  return base + (rank === 9 ? 1 : rank + 1);
}

export const EAST = 41;
export const SOUTH = 42;
export const WEST = 43;
export const NORTH = 44;
