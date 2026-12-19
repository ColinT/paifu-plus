export type ScoreLimit = {
  readonly base: number;
  readonly limitName: string | null;
};

/** Base points `a` (payments are multiples of this), plus any limit name. */
export function getLimitBase(han: number, fu: number, yakumanCount: number): ScoreLimit {
  if (yakumanCount > 0) {
    return {
      base: 8000 * yakumanCount,
      limitName: yakumanCount === 1 ? '役満' : `${yakumanCount}倍役満`,
    };
  }
  if (han >= 13) {
    return { base: 8000, limitName: '数え役満' };
  }
  if (han >= 11) {
    return { base: 6000, limitName: '三倍満' };
  }
  if (han >= 8) {
    return { base: 4000, limitName: '倍満' };
  }
  if (han >= 6) {
    return { base: 3000, limitName: '跳満' };
  }
  if (han >= 5) {
    return { base: 2000, limitName: '満貫' };
  }
  const base = fu * Math.pow(2, 2 + han);
  if (base >= 2000) {
    return { base: 2000, limitName: '満貫' };
  }
  return { base, limitName: null };
}
