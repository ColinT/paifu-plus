/** Han/fu to points, limit hands, and per-seat delta construction. */

import type { Rules } from './types.js';

export interface Limit {
  base: number;
  name: string | null;
}

function yakumanLimitName(yakuman: number): string {
  if (yakuman === 1) return 'Yakuman';
  if (yakuman === 2) return 'Double Yakuman';
  if (yakuman === 3) return 'Triple Yakuman';
  return `${yakuman}x Yakuman`;
}

/** Base points `a` (payments are multiples of this), plus any limit name. */
export function limitBase(han: number, fu: number, yakuman: number, rules: Rules): Limit {
  if (yakuman > 0) return { base: 8000 * yakuman, name: yakumanLimitName(yakuman) };
  if (han >= 13) return { base: 8000, name: 'Counted Yakuman' };
  if (han >= 11) return { base: 6000, name: 'Triple Mangan' };
  if (han >= 8) return { base: 4000, name: 'Double Mangan' };
  if (han >= 6) return { base: 3000, name: 'Half Mangan' };
  if (han >= 5) return { base: 2000, name: 'Mangan' };
  const base = fu * Math.pow(2, 2 + han);
  if (rules.kiriageMangan && ((han === 4 && fu === 30) || (han === 3 && fu === 60)))
    return { base: 2000, name: 'Mangan' };
  if (base >= 2000) return { base: 2000, name: 'Mangan' };
  return { base, name: null };
}

const roundUp = (value: number) => Math.ceil(value / 100) * 100;

function scorePrefix(fu: number, han: number, limitName: string | null): string {
  if (limitName) return limitName;
  return `${fu} fu ${han} han`;
}

/** Human-readable payment summary (English until i18n). */
export function scoreString(
  base: number,
  fu: number,
  han: number,
  limitName: string | null,
  isDealer: boolean,
  isTsumo: boolean,
): string {
  const prefix = scorePrefix(fu, han, limitName);
  if (isTsumo) {
    if (isDealer) return `${prefix} ${roundUp(base * 2)} points from all`;
    return `${prefix} ${roundUp(base)}-${roundUp(base * 2)} points`;
  }
  return `${prefix} ${roundUp(base * (isDealer ? 6 : 4))} points`;
}

export interface AgariPayments {
  /** per-seat deltas (indexed 0..3). */
  deltas: number[];
  winnerGain: number;
}

/**
 * Build per-seat deltas for a win. winner/from/dealerSeat are indices into the
 * 4-array; from === winner means tsumo. Honba adds 300 (ron) / 100 each (tsumo);
 * the winner also collects sticks*1000 riichi deposits.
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
      for (let seat = 0; seat < 4; seat++)
        if (seat !== winner) {
          deltas[seat] -= each;
          gain += each;
        }
    } else {
      const nonDealerPay = roundUp(base) + honba * 100;
      const dealerPay = roundUp(base * 2) + honba * 100;
      for (let seat = 0; seat < 4; seat++) {
        if (seat === winner) continue;
        const pay = seat === dealerSeat ? dealerPay : nonDealerPay;
        deltas[seat] -= pay;
        gain += pay;
      }
    }
  } else {
    const total = roundUp(base * (isDealer ? 6 : 4)) + honba * 300;
    deltas[from] -= total;
    gain += total;
  }
  gain += sticks * 1000;
  deltas[winner] += gain;
  return { deltas, winnerGain: gain };
}

/** Ryuukyoku noten payments: 3000 total exchanged between tenpai and noten. */
export function ryuukyokuDeltas(tenpai: boolean[]): number[] {
  const tenpaiCount = tenpai.filter(Boolean).length;
  const deltas = [0, 0, 0, 0];
  if (tenpaiCount === 0 || tenpaiCount === 4) return deltas;
  const recv = 3000 / tenpaiCount;
  const pay = 3000 / (4 - tenpaiCount);
  for (let seat = 0; seat < 4; seat++) {
    deltas[seat] = tenpai[seat] ? recv : -pay;
  }
  return deltas;
}
