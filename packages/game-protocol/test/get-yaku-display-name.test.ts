import { describe, expect, it } from 'vitest';
import { Yaku } from '../src/yaku.js';
import { getYakuDisplayName } from '../src/get-yaku-display-name.js';

describe('getYakuDisplayName', () => {
  it('uses romaji only, with short labels where defined', () => {
    expect(getYakuDisplayName(Yaku.ClosedTsumo)).toBe('tsumo');
    expect(getYakuDisplayName(Yaku.MixedTripleSequence)).toBe('sanshoku');
    expect(getYakuDisplayName(Yaku.AllSimples)).toBe('tanyao');
    expect(getYakuDisplayName(Yaku.OpenRiichi)).toBe('open_riichi');
    expect(getYakuDisplayName(Yaku.TripleTriplets)).toBe('sanshoku_doukou');
  });
});
