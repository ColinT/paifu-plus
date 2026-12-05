/** Scoring / decomposition identity (aka stripped). Not a physical tile variant. */

export const MAN = 0;
export const PIN = 9;
export const SOU = 18;
export const HONOR = 27;

export type Suit = 'm' | 'p' | 's';
export type Honor = 'east' | 'south' | 'west' | 'north' | 'haku' | 'hatsu' | 'chun';

export type TileIdentity =
  | { readonly kind: 'suited'; readonly suit: Suit; readonly rank: number }
  | { readonly kind: 'honor'; readonly honor: Honor };

export function identity34(identity: TileIdentity): number {
  if (identity.kind === 'honor') {
    const honorOrder: Honor[] = ['east', 'south', 'west', 'north', 'haku', 'hatsu', 'chun'];
    return HONOR + honorOrder.indexOf(identity.honor);
  }
  const suitBase = identity.suit === 'm' ? MAN : identity.suit === 'p' ? PIN : SOU;
  return suitBase + (identity.rank - 1);
}

export function suitedIdentity(suit: Suit, rank: number): TileIdentity {
  if (rank < 1 || rank > 9) throw new Error(`${suit} rank out of range: ${rank}`);
  return { kind: 'suited', suit, rank };
}

export function honorIdentity(honor: Honor): TileIdentity {
  return { kind: 'honor', honor };
}

export function isHonorIndex(tileIndex: number): boolean {
  return tileIndex >= HONOR;
}

export function isTerminal(tileIndex: number): boolean {
  return !isHonorIndex(tileIndex) && (tileIndex % 9 === 0 || tileIndex % 9 === 8);
}

export function isTerminalOrHonor(tileIndex: number): boolean {
  return isHonorIndex(tileIndex) || isTerminal(tileIndex);
}

export function suitOfIndex(tileIndex: number): number {
  return tileIndex < HONOR ? Math.floor(tileIndex / 9) : 3;
}

export function rankOf(tileIndex: number): number {
  return tileIndex < HONOR ? (tileIndex % 9) + 1 : 0;
}

export function canSequenceAtIndex(tileIndex: number): boolean {
  return tileIndex < HONOR && tileIndex % 9 <= 6;
}

export function identitiesEqual(left: TileIdentity, right: TileIdentity): boolean {
  if (left.kind !== right.kind) return false;
  if (left.kind === 'honor') return left.honor === (right as typeof left).honor;
  const suitedRight = right as Extract<TileIdentity, { kind: 'suited' }>;
  return left.suit === suitedRight.suit && left.rank === suitedRight.rank;
}
