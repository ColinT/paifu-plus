import type { OriginalSeat } from '../seats/original-seat.js';

/** Match-level counters and scores (log authority). */
export interface MatchContext {
  readonly scores: ReadonlyMap<OriginalSeat, number>;
  readonly roundIndex: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly seed: string;
}
