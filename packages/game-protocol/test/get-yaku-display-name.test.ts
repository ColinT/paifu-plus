import { describe, expect, it } from 'vitest';
import { Yaku } from '../src/yaku.js';
import { getYakuDisplayName } from '../src/get-yaku-display-name.js';

describe('getYakuDisplayName', () => {
  it('uses short score-screen labels instead of wire snake_case ids', () => {
    expect(getYakuDisplayName(Yaku.ClosedTsumo)).toBe('tsumo');
    expect(getYakuDisplayName(Yaku.MixedTripleSequence)).toBe('sanshoku');
    expect(getYakuDisplayName(Yaku.AllSimples)).toBe('tanyao');
  });
});
