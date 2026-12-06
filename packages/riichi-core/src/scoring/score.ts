import type { MatchPaymentsPolicy } from './match-payments-policy.js';
import { createStandardMatchPayments } from './match-payments-policy.js';

/** Per-seat payment deltas for agari and ryuukyoku (standard four-player math). */

export interface AgariPayments {
  /** per-seat deltas (indexed 0..3). */
  deltas: number[];
  winnerGain: number;
}

const defaultPayments = createStandardMatchPayments({
  riichiDeposit: 1000,
  riichiStickPayout: 1000,
  honbaTsumoPerPayer: 100,
  honbaRonFromLoser: 300,
  exhaustiveDrawPool: 3000,
});

/** @deprecated Prefer {@link RiichiRuleset.matchPayments}. */
export function agariDeltas(opts: {
  winner: number;
  from: number;
  dealerSeat: number;
  isTsumo: boolean;
  base: number;
  honba: number;
  sticks: number;
}): AgariPayments {
  return defaultPayments.agariDeltas(opts);
}

/** @deprecated Prefer {@link RiichiRuleset.matchPayments}. */
export function ryuukyokuDeltas(tenpai: boolean[]): number[] {
  return [...defaultPayments.exhaustiveDrawDeltas(tenpai)];
}

export function agariDeltasWithPolicy(
  payments: MatchPaymentsPolicy,
  opts: Parameters<MatchPaymentsPolicy['agariDeltas']>[0],
): AgariPayments {
  return payments.agariDeltas(opts);
}

export function ryuukyokuDeltasWithPolicy(
  payments: MatchPaymentsPolicy,
  tenpai: readonly boolean[],
): readonly number[] {
  return payments.exhaustiveDrawDeltas(tenpai);
}
