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

export function isRedFive(t: TileCode): boolean {
  return t === 51 || t === 52 || t === 53;
}

/** Strip aka markers to plain tile code (51 → 15, +100 → plain). */
export function normalizeTile(t: TileCode): TileCode {
  if (t >= 100) return t - 100;
  switch (t) {
    case 51:
      return 15;
    case 52:
      return 25;
    case 53:
      return 35;
    default:
      return t;
  }
}

export function compareTiles(a: TileCode, b: TileCode): number {
  return normalizeTile(a) - normalizeTile(b) || a - b;
}

export function indicatorToDora(t: TileCode): TileCode {
  const n = normalizeTile(t);
  if (n >= 41 && n <= 44) return n === 44 ? 41 : n + 1;
  if (n >= 45 && n <= 47) return n === 47 ? 45 : n + 1;
  const base = Math.floor(n / 10) * 10;
  const r = n % 10;
  return base + (r === 9 ? 1 : r + 1);
}

export const EAST = 41;
export const SOUTH = 42;
export const WEST = 43;
export const NORTH = 44;
