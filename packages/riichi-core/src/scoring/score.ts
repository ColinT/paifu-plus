/** Per-seat payment deltas for agari and ryuukyoku (standard four-player math). */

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
const roundUp = (value: number) => Math.ceil(value / 100) * 100;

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
