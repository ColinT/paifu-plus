import type { OriginalSeat } from './seats/original-seat.js';

/**
 * Where the dice roll broke the combined wall ring. The shape is part of the shared kyoku state
 * contract; the break/rotation mechanic itself is owned by the ruleset (see `@paifu/rulesets`'s
 * `draw-discard/wall-break.ts`).
 */
export type WallBreak = {
  readonly brokenOriginalSeat: OriginalSeat;
  /** 0-based index of the last stack counted from that wall's player-right end. */
  readonly stackIndexFromPlayerRight: number;
};
