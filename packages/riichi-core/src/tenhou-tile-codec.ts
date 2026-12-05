/**
 * Tenhou / paifu-plus log numeric codes — interop only, not the engine tile model.
 */

export type TenhouTileCode = number;

const RED_CODE: Record<'m' | 'p' | 's', number> = { m: 51, p: 52, s: 53 };

export function tenhouTile(suit: 'm' | 'p' | 's' | 'z', rank: number, red = false): TenhouTileCode {
  if (suit === 'z') return 40 + rank;
  if (red) return RED_CODE[suit];
  return (suit === 'm' ? 10 : suit === 'p' ? 20 : 30) + rank;
}
