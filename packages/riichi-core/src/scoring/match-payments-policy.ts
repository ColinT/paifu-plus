import type { AgariPayments } from './score.js';

/** Ruleset-owned honba, riichi-stick, and exhaustive-draw payment math. */
export interface MatchPaymentsPolicy {
  readonly riichiDeposit: number;
  readonly riichiStickPayout: number;
  readonly honbaTsumoPerPayer: number;
  readonly honbaRonFromLoser: number;
  readonly exhaustiveDrawPool: number;
  agariDeltas(opts: {
    winner: number;
    from: number;
    dealerSeat: number;
    isTsumo: boolean;
    base: number;
    honba: number;
    sticks: number;
  }): AgariPayments;
  exhaustiveDrawDeltas(tenpai: readonly boolean[]): readonly number[];
}

const roundUp = (value: number) => Math.ceil(value / 100) * 100;

export function createStandardMatchPayments(config: {
  readonly riichiDeposit: number;
  readonly riichiStickPayout: number;
  readonly honbaTsumoPerPayer: number;
  readonly honbaRonFromLoser: number;
  readonly exhaustiveDrawPool: number;
}): MatchPaymentsPolicy {
  return {
    ...config,
    agariDeltas(opts) {
      const { winner, from, dealerSeat, isTsumo, base, honba, sticks } = opts;
      const isDealer = winner === dealerSeat;
      const deltas = [0, 0, 0, 0];
      let gain = 0;

      if (isTsumo) {
        if (isDealer) {
          const each = roundUp(base * 2) + honba * config.honbaTsumoPerPayer;
          for (let seat = 0; seat < 4; seat++)
            if (seat !== winner) {
              deltas[seat] -= each;
              gain += each;
            }
        } else {
          const nonDealerPay = roundUp(base) + honba * config.honbaTsumoPerPayer;
          const dealerPay = roundUp(base * 2) + honba * config.honbaTsumoPerPayer;
          for (let seat = 0; seat < 4; seat++) {
            if (seat === winner) continue;
            const pay = seat === dealerSeat ? dealerPay : nonDealerPay;
            deltas[seat] -= pay;
            gain += pay;
          }
        }
      } else {
        const total = roundUp(base * (isDealer ? 6 : 4)) + honba * config.honbaRonFromLoser;
        deltas[from] -= total;
        gain += total;
      }
      gain += sticks * config.riichiStickPayout;
      deltas[winner] += gain;
      return { deltas, winnerGain: gain };
    },
    exhaustiveDrawDeltas(tenpai) {
      const tenpaiCount = tenpai.filter(Boolean).length;
      const deltas = [0, 0, 0, 0];
      if (tenpaiCount === 0 || tenpaiCount === 4) return deltas;
      const pool = config.exhaustiveDrawPool;
      const recv = pool / tenpaiCount;
      const pay = pool / (4 - tenpaiCount);
      for (let seat = 0; seat < 4; seat++) {
        deltas[seat] = tenpai[seat] ? recv : -pay;
      }
      return deltas;
    },
  };
}
