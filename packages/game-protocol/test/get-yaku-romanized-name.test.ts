import { describe, expect, it } from 'vitest';
import { Yaku } from '../src/yaku.js';
import { getYakuRomanizedName } from '../src/get-yaku-romanized-name.js';

describe('getYakuRomanizedName', () => {
  it('returns the wire id for every yaku', () => {
    expect(getYakuRomanizedName(Yaku.ClosedTsumo)).toBe('menzen_tsumo');
    expect(getYakuRomanizedName(Yaku.AllSimples)).toBe('tanyao');
    expect(getYakuRomanizedName(Yaku.OpenRiichi)).toBe('open_riichi');
    expect(getYakuRomanizedName(Yaku.MixedTripleSequence)).toBe('sanshoku_doujun');
  });
});
