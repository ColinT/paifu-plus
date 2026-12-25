/** How many East-round kyoku a registered draw/discard ruleset plays before the match ends. */
export enum DrawDiscardMatchLength {
  OneKyoku = 'one-kyoku',
  TonpuEast = 'tonpu-east',
  HanchanYonma = 'hanchan-yonma',
}

/** East 4 (`kyoku.round` 3). East is always played in full; no 30k cutoff during East. */
export const TONPU_EAST_LAST_ROUND_INDEX = 3;

/** South 1–4 (`kyoku.round` 4–7), sudden-death extension when nobody has 30k after East 4. */
export const TONPU_SOUTH_FIRST_ROUND_INDEX = 4;
export const TONPU_SOUTH_LAST_ROUND_INDEX = 7;

/** Match must not deal West 1; non-renchan after South 4 ends the match at this index. */
export const TONPU_WEST_FIRST_ROUND_INDEX = 8;

/** During South only: first seat to reach this score after a hand ends the match. */
export const TONPU_SUDDEN_DEATH_SCORE = 30_000;
