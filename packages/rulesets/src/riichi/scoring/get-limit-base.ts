export type ScoreLimit = {
  readonly base: number;
  readonly limitName: string | null;
};

/** Base points `a` (payments are multiples of this), plus any limit name. */
export function getLimitBase(han: number, fu: number, yakumanCount: number): ScoreLimit {
  if (yakumanCount > 0) {
    return {
      base: 8000 * yakumanCount,
      limitName: yakumanCount === 1 ? 'Yakuman' : `${yakumanCount}x Yakuman`,
    };
  }
  if (han >= 13) {
    return { base: 8000, limitName: 'Counted yakuman' };
  }
  if (han >= 11) {
    return { base: 6000, limitName: 'Sanbaiman' };
  }
  if (han >= 8) {
    return { base: 4000, limitName: 'Baiman' };
  }
  if (han >= 6) {
    return { base: 3000, limitName: 'Haneman' };
  }
  if (han >= 5) {
    return { base: 2000, limitName: 'Mangan' };
  }
  const base = fu * Math.pow(2, 2 + han);
  if (base >= 2000) {
    return { base: 2000, limitName: 'Mangan' };
  }
  return { base, limitName: null };
}
