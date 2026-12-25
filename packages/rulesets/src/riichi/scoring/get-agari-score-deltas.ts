import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  originalSeatOrdinal,
  type OriginalSeat,
} from '@paifu/riichi-core';

function roundUpToHundreds(points: number): number {
  return Math.ceil(points / 100) * 100;
}

export type AgariScoreDeltasResult = {
  readonly scoreDeltas: readonly [number, number, number, number];
  readonly winnerGain: number;
};

export function getAgariScoreDeltas(options: {
  readonly winner: OriginalSeat;
  readonly loser: OriginalSeat | null;
  readonly dealerOriginalSeat: OriginalSeat;
  readonly isTsumo: boolean;
  readonly base: number;
  readonly honba: number;
  readonly riichiSticks: number;
}): AgariScoreDeltasResult {
  const { winner, loser, dealerOriginalSeat, isTsumo, base, honba, riichiSticks } = options;
  const deltas: [number, number, number, number] = [0, 0, 0, 0];
  const isDealer = winner === dealerOriginalSeat;
  let gain = 0;

  if (isTsumo) {
    if (isDealer) {
      const each = roundUpToHundreds(base * 2) + honba * 100;
      for (const seat of ORIGINAL_SEATS_COMPASS_ORDER) {
        if (seat === winner) {
          continue;
        }
        const ordinal = originalSeatOrdinal(seat);
        deltas[ordinal] -= each;
        gain += each;
      }
    } else {
      const nonDealerPay = roundUpToHundreds(base) + honba * 100;
      const dealerPay = roundUpToHundreds(base * 2) + honba * 100;
      for (const seat of ORIGINAL_SEATS_COMPASS_ORDER) {
        if (seat === winner) {
          continue;
        }
        const pay = seat === dealerOriginalSeat ? dealerPay : nonDealerPay;
        const ordinal = originalSeatOrdinal(seat);
        deltas[ordinal] -= pay;
        gain += pay;
      }
    }
  } else {
    if (loser === null) {
      throw new Error('ron score deltas require a loser seat');
    }
    const total = roundUpToHundreds(base * (isDealer ? 6 : 4)) + honba * 300;
    deltas[originalSeatOrdinal(loser)] -= total;
    gain += total;
  }

  gain += riichiSticks * 1000;
  deltas[originalSeatOrdinal(winner)] += gain;

  return { scoreDeltas: deltas, winnerGain: gain };
}
