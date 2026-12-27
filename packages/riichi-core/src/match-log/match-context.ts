import type { OriginalSeatByLobbyChairIndex } from '../match-lobby-original-seat-layout.js';
import type { OriginalSeat } from '../seats/original-seat.js';

/** Match-level counters and scores (log authority). */
export interface MatchContext {
  readonly scores: ReadonlyMap<OriginalSeat, number>;
  readonly roundIndex: number;
  readonly honba: number;
  readonly riichiSticks: number;
  /** Wall shuffle seed (server / log only — not sent to clients). */
  readonly seed: string;
  /** Client table UX seed for opponent tedashi phantom-gap placement (not the wall seed). */
  readonly opponentTedashiAnimationSeed: string;
  /**
   * Lobby chair index → match {@link OriginalSeat} for this entire match (not reshuffled per kyoku).
   * Distinct from wire lobby `seat` semantics after start — use only to resolve bindings.
   */
  readonly originalSeatByLobbyChairIndex: OriginalSeatByLobbyChairIndex;
}
