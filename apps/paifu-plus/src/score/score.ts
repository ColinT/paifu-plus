/** Han/fu → points, limit hands, and per-seat delta construction. */

import { formatScoreLimitKindJa, ScoreLimitKind } from './score-limit-kind.js';
import type { Rules } from './types.js';

export interface Limit {
  base: number;
  kind: ScoreLimitKind | null;
}

function yakumanLimitKind(yakumanCount: number): ScoreLimitKind {
  if (yakumanCount >= 3) return ScoreLimitKind.TripleYakuman;
  if (yakumanCount === 2) return ScoreLimitKind.DoubleYakuman;
  return ScoreLimitKind.Yakuman;
}

/** Base points `a` (payments are multiples of this), plus any limit band. */
export function limitBase(han: number, fu: number, yakuman: number, rules: Rules): Limit {
  if (yakuman > 0) return { base: 8000 * yakuman, kind: yakumanLimitKind(yakuman) };
  if (han >= 13) return { base: 8000, kind: ScoreLimitKind.CountedYakuman };
  if (han >= 11) return { base: 6000, kind: ScoreLimitKind.TripleMangan };
  if (han >= 8) return { base: 4000, kind: ScoreLimitKind.DoubleMangan };
  if (han >= 6) return { base: 3000, kind: ScoreLimitKind.HalfMangan };
  if (han >= 5) return { base: 2000, kind: ScoreLimitKind.Mangan };
  const base = fu * Math.pow(2, 2 + han);
  if (rules.kiriageMangan && ((han === 4 && fu === 30) || (han === 3 && fu === 60))) {
    return { base: 2000, kind: ScoreLimitKind.Mangan };
  }
  if (base >= 2000) return { base: 2000, kind: ScoreLimitKind.Mangan };
  return { base, kind: null };
}

const roundUp = (n: number) => Math.ceil(n / 100) * 100;

/** tenhou-style score string, e.g. "30符3飜3900点", "満貫8000点". */
export function scoreString(
  base: number,
  fu: number,
  han: number,
  limitKind: ScoreLimitKind | null,
  yakumanCount: number,
  isDealer: boolean,
  isTsumo: boolean,
): string {
  const prefix =
    limitKind !== null ? formatScoreLimitKindJa(limitKind, yakumanCount) : `${fu}符${han}飜`;
  if (isTsumo) {
    if (isDealer) return `${prefix}${roundUp(base * 2)}点∀`;
    return `${prefix}${roundUp(base)}-${roundUp(base * 2)}点`;
  }
  return `${prefix}${roundUp(base * (isDealer ? 6 : 4))}点`;
}

export interface AgariPayments {
  /** per-seat deltas (indexed 0..3). */
  deltas: number[];
  winnerGain: number;
}

/**
 * Build per-seat deltas for a win. winner/from/dealerSeat are indices into the
 * 4-array; from === winner ⇒ tsumo. Honba adds 300 (ron) / 100 each (tsumo);
 * the winner also collects `sticks`×1000 riichi deposits.
 */
export function agariDeltas(opts: {
  winner: number;
  from: number;
  dealerSeat: number;
  isTsumo: boolean;
  base: number;
  honba: number;
  sticks: number;
}): AgariPayments {
  const { winner, from, dealerSeat, isTsumo, base, honba, sticks } = opts;
  const isDealer = winner === dealerSeat;
  const deltas = [0, 0, 0, 0];
  let gain = 0;

  if (isTsumo) {
    if (isDealer) {
      const each = roundUp(base * 2) + honba * 100;
      for (let s = 0; s < 4; s++) if (s !== winner) { deltas[s] -= each; gain += each; }
    } else {
      const nonDealerPay = roundUp(base) + honba * 100;
      const dealerPay = roundUp(base * 2) + honba * 100;
      for (let s = 0; s < 4; s++) {
        if (s === winner) continue;
        const pay = s === dealerSeat ? dealerPay : nonDealerPay;
        deltas[s] -= pay; gain += pay;
      }
    }
  } else {
    const total = roundUp(base * (isDealer ? 6 : 4)) + honba * 300;
    deltas[from] -= total; gain += total;
  }
  gain += sticks * 1000;
  deltas[winner] += gain;
  return { deltas, winnerGain: gain };
}

/** Ryuukyoku noten payments: 3000 total exchanged between tenpai and noten. */
export function ryuukyokuDeltas(tenpai: boolean[]): number[] {
  const t = tenpai.filter(Boolean).length;
  const deltas = [0, 0, 0, 0];
  if (t === 0 || t === 4) return deltas;
  const recv = 3000 / t;
  const pay = 3000 / (4 - t);
  for (let s = 0; s < 4; s++) deltas[s] = tenpai[s] ? recv : -pay;
  return deltas;
}
