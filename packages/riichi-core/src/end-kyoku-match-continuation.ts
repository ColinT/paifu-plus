import type { HandEndPayment } from '@paifu/game-protocol';
import type { HandEndSummary } from './hand-end-summary.js';
import type { KyokuState } from './kyoku-state.js';
import type { MatchContext } from './match-log/match-context.js';
import type { OriginalSeat } from './seats/original-seat.js';

export type MatchNextKyokuDealParams = {
  readonly dealerOriginalSeat: OriginalSeat;
  readonly roundIndex: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly dealSeed: string;
};

export type EndKyokuMatchContinuationContext = {
  readonly matchBeforeScores: ReadonlyMap<OriginalSeat, number>;
  readonly match: MatchContext;
  readonly endedKyoku: KyokuState;
  readonly handEnd: HandEndSummary;
};

export type EndKyokuMatchContinuation = {
  readonly isMatchContinuing: boolean;
  readonly match: MatchContext;
  readonly nextDealParams: MatchNextKyokuDealParams | null;
  readonly matchEndPayments: readonly HandEndPayment[];
};
