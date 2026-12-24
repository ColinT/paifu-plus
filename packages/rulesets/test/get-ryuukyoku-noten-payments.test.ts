import { HandEndPaymentKind } from '@paifu/game-protocol';
import { OriginalSeat } from '@paifu/riichi-core';
import { describe, expect, it } from 'vitest';
import {
  getRyuukyokuNotenPayments,
  getScoreDeltasFromHandEndPayments,
} from '../src/draw-discard/scoring/get-agari-hand-end-payments.js';

describe('getRyuukyokuNotenPayments', () => {
  it('exchanges 3000 between noten and tenpai', () => {
    const payments = getRyuukyokuNotenPayments([OriginalSeat.North]);
    expect(payments.length).toBe(3);
    expect(payments.every((payment) => payment.kind === HandEndPaymentKind.RyuukyokuNoten)).toBe(
      true,
    );
    const deltas = getScoreDeltasFromHandEndPayments(payments);
    expect(deltas.reduce((sum, delta) => sum + delta, 0)).toBe(0);
    expect(deltas[3]).toBe(3000);
    expect(deltas[0]).toBe(-1000);
    expect(deltas[1]).toBe(-1000);
    expect(deltas[2]).toBe(-1000);
  });

  it('is zero-sum when two seats are tenpai', () => {
    const payments = getRyuukyokuNotenPayments([OriginalSeat.South, OriginalSeat.West]);
    const deltas = getScoreDeltasFromHandEndPayments(payments);
    expect(deltas.reduce((sum, delta) => sum + delta, 0)).toBe(0);
    expect(deltas[0]).toBe(-1500);
    expect(deltas[1]).toBe(1500);
    expect(deltas[2]).toBe(1500);
    expect(deltas[3]).toBe(-1500);
  });
});
