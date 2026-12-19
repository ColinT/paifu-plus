/** How many East-round kyoku a registered draw/discard ruleset plays before the match ends. */
export enum DrawDiscardMatchLength {
  OneKyoku = 'one-kyoku',
  TonpuEast = 'tonpu-east',
}

/** East 4 is round index 3; the match ends before a fifth East dealer rotation (index 4). */
export const TONPU_EAST_MAX_ROUND_INDEX = 3;

/** Optional early match end once any seat reaches this score after a hand's payments apply. */
export const TONPU_EAST_EARLY_END_SCORE = 30_000;
