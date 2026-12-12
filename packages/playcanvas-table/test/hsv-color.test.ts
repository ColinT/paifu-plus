import { describe, expect, it } from 'vitest';
import { getRgbColorFromHsv } from '../src/hsv-color.js';

function expectCloseColor(
  color: { r: number; g: number; b: number },
  expected: { r: number; g: number; b: number },
): void {
  expect(color.r).toBeCloseTo(expected.r, 2);
  expect(color.g).toBeCloseTo(expected.g, 2);
  expect(color.b).toBeCloseTo(expected.b, 2);
}

describe('getRgbColorFromHsv', () => {
  it('converts pure red (hue 0)', () => {
    expectCloseColor(getRgbColorFromHsv(0, 1, 1), { r: 1, g: 0, b: 0 });
  });

  it('converts pure green (hue 120)', () => {
    expectCloseColor(getRgbColorFromHsv(120, 1, 1), { r: 0, g: 1, b: 0 });
  });

  it('converts pure blue (hue 240)', () => {
    expectCloseColor(getRgbColorFromHsv(240, 1, 1), { r: 0, g: 0, b: 1 });
  });

  it('converts cyan (hue 180)', () => {
    expectCloseColor(getRgbColorFromHsv(180, 1, 1), { r: 0, g: 1, b: 1 });
  });

  it('wraps hue values outside 0–360', () => {
    expectCloseColor(getRgbColorFromHsv(480, 1, 1), getRgbColorFromHsv(120, 1, 1));
    expectCloseColor(getRgbColorFromHsv(-60, 1, 1), getRgbColorFromHsv(300, 1, 1));
  });

  it('produces white when saturation is zero, regardless of hue', () => {
    expectCloseColor(getRgbColorFromHsv(187, 0, 1), { r: 1, g: 1, b: 1 });
  });

  it('produces black when value is zero, regardless of hue and saturation', () => {
    expectCloseColor(getRgbColorFromHsv(187, 0.84, 0), { r: 0, g: 0, b: 0 });
  });

  it('scales brightness with value at full saturation', () => {
    const color = getRgbColorFromHsv(0, 1, 0.5);
    expectCloseColor(color, { r: 0.5, g: 0, b: 0 });
  });
});
