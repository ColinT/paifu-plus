import {
  HandEndPaymentKind,
  HandEndPaymentParticipant,
  type HandEndPayment,
  type HandEndPaymentParty,
} from '@paifu/game-protocol';
import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  originalSeatOrdinal,
  type OriginalSeat,
} from '@paifu/riichi-core';
import { RIICHI_STICK_POINTS } from '../riichi-stick.js';

function roundUpToHundreds(points: number): number {
  return Math.ceil(points / 100) * 100;
}

function seatParty(originalSeat: OriginalSeat): HandEndPaymentParty {
  return originalSeat;
}

const bankParty: HandEndPaymentParty = HandEndPaymentParticipant.Bank;

const RYUUKYOKU_NOTEN_POINT_POOL = 3000;

/** Noten → tenpai transfers on exhaustive draw (zero when all or none are tenpai). */
export function getRyuukyokuNotenPayments(
  tenpaiOriginalSeats: readonly OriginalSeat[],
): HandEndPayment[] {
  const tenpaiCount = tenpaiOriginalSeats.length;
  if (tenpaiCount === 0 || tenpaiCount === 4) {
    return [];
  }
  const notenCount = ORIGINAL_SEATS_COMPASS_ORDER.length - tenpaiCount;
  const payPerNotenSeat = RYUUKYOKU_NOTEN_POINT_POOL / notenCount;
  const payPerNotenToTenpaiPair = payPerNotenSeat / tenpaiCount;
  const payments: HandEndPayment[] = [];
  const tenpaiSet = new Set(tenpaiOriginalSeats);
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    if (tenpaiSet.has(originalSeat)) {
      continue;
    }
    const from = seatParty(originalSeat);
    for (const tenpaiSeat of tenpaiOriginalSeats) {
      payments.push({
        kind: HandEndPaymentKind.RyuukyokuNoten,
        from,
        to: seatParty(tenpaiSeat),
        points: payPerNotenToTenpaiPair,
      });
    }
  }
  return payments;
}

export function getTableRiichiStickPayments(options: {
  readonly winner: OriginalSeat;
  readonly riichiSticks: number;
}): HandEndPayment[] {
  if (options.riichiSticks <= 0) {
    return [];
  }
  const points = options.riichiSticks * RIICHI_STICK_POINTS;
  return [
    {
      kind: HandEndPaymentKind.TableRiichiSticks,
      from: bankParty,
      to: seatParty(options.winner),
      points,
    },
  ];
}

export function getAgariHandEndPayments(options: {
  readonly winner: OriginalSeat;
  readonly loser: OriginalSeat | null;
  readonly dealerOriginalSeat: OriginalSeat;
  readonly isTsumo: boolean;
  readonly base: number;
  readonly honba: number;
  readonly riichiSticks: number;
}): HandEndPayment[] {
  const payments: HandEndPayment[] = [];
  const { winner, loser, dealerOriginalSeat, isTsumo, base, honba, riichiSticks } = options;
  const winnerParty = seatParty(winner);
  const isDealer = winner === dealerOriginalSeat;

  if (isTsumo) {
    if (isDealer) {
      const handEach = roundUpToHundreds(base * 2);
      const honbaEach = honba * 100;
      for (const seat of ORIGINAL_SEATS_COMPASS_ORDER) {
        if (seat === winner) {
          continue;
        }
        const from = seatParty(seat);
        if (handEach > 0) {
          payments.push({
            kind: HandEndPaymentKind.Hand,
            from,
            to: winnerParty,
            points: handEach,
          });
        }
        if (honbaEach > 0) {
          payments.push({
            kind: HandEndPaymentKind.Honba,
            from,
            to: winnerParty,
            points: honbaEach,
          });
        }
      }
    } else {
      const handNonDealer = roundUpToHundreds(base);
      const handDealer = roundUpToHundreds(base * 2);
      const honbaNonDealer = honba * 100;
      const honbaDealer = honba * 100;
      for (const seat of ORIGINAL_SEATS_COMPASS_ORDER) {
        if (seat === winner) {
          continue;
        }
        const from = seatParty(seat);
        const handPay = seat === dealerOriginalSeat ? handDealer : handNonDealer;
        const honbaPay = seat === dealerOriginalSeat ? honbaDealer : honbaNonDealer;
        if (handPay > 0) {
          payments.push({
            kind: HandEndPaymentKind.Hand,
            from,
            to: winnerParty,
            points: handPay,
          });
        }
        if (honbaPay > 0) {
          payments.push({
            kind: HandEndPaymentKind.Honba,
            from,
            to: winnerParty,
            points: honbaPay,
          });
        }
      }
    }
  } else {
    if (loser === null) {
      throw new Error('ron hand end payments require a loser seat');
    }
    const handTotal = roundUpToHundreds(base * (isDealer ? 6 : 4));
    const honbaTotal = honba * 300;
    const from = seatParty(loser);
    if (handTotal > 0) {
      payments.push({
        kind: HandEndPaymentKind.Hand,
        from,
        to: winnerParty,
        points: handTotal,
      });
    }
    if (honbaTotal > 0) {
      payments.push({
        kind: HandEndPaymentKind.Honba,
        from,
        to: winnerParty,
        points: honbaTotal,
      });
    }
  }

  payments.push(...getTableRiichiStickPayments({ winner, riichiSticks }));
  return payments;
}

export function getRiichiDepositPayments(
  riichiOriginalSeats: readonly OriginalSeat[],
): HandEndPayment[] {
  const payments: HandEndPayment[] = [];
  for (const originalSeat of riichiOriginalSeats) {
    payments.push({
      kind: HandEndPaymentKind.RiichiDeposit,
      from: seatParty(originalSeat),
      to: bankParty,
      points: RIICHI_STICK_POINTS,
    });
  }
  return payments;
}

export function getMatchRiichiPotPayment(options: {
  readonly recipient: OriginalSeat;
  readonly riichiSticks: number;
}): HandEndPayment | null {
  if (options.riichiSticks <= 0) {
    return null;
  }
  return {
    kind: HandEndPaymentKind.MatchRiichiPot,
    from: bankParty,
    to: seatParty(options.recipient),
    points: options.riichiSticks * RIICHI_STICK_POINTS,
  };
}

export function getScoreDeltasFromHandEndPayments(
  payments: readonly HandEndPayment[],
): readonly [number, number, number, number] {
  const deltas: [number, number, number, number] = [0, 0, 0, 0];

  function applyPartyDelta(party: HandEndPaymentParty, amount: number, sign: 1 | -1): void {
    if (party === HandEndPaymentParticipant.Bank) {
      return;
    }
    const ordinal = originalSeatOrdinal(party);
    deltas[ordinal] += sign * amount;
  }

  for (const payment of payments) {
    applyPartyDelta(payment.from, payment.points, -1);
    applyPartyDelta(payment.to, payment.points, 1);
  }
  return deltas;
}
