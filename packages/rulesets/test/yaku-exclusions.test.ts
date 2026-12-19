import { describe, expect, it } from 'vitest';
import { Yaku } from '@paifu/game-protocol';
import { AgariInterpretationKind } from '../src/draw-discard/agari/agari-interpretation-kind.js';
import { getYakuLinesAfterExclusions } from '../src/draw-discard/yaku/get-yaku-lines-after-exclusions.js';

describe('getYakuLinesAfterExclusions', () => {
  it('removes iipeikou when ryanpeikou is present', () => {
    const lines = getYakuLinesAfterExclusions(
      [
        { yaku: Yaku.Ryanpeikou, han: 3 },
        { yaku: Yaku.Iipeikou, han: 1 },
      ],
      AgariInterpretationKind.Standard,
    );
    expect(lines).toEqual([{ yaku: Yaku.Ryanpeikou, han: 3 }]);
  });

  it('removes seven pairs when ryanpeikou is present on a standard interpretation', () => {
    const lines = getYakuLinesAfterExclusions(
      [
        { yaku: Yaku.Ryanpeikou, han: 3 },
        { yaku: Yaku.SevenPairs, han: 2 },
      ],
      AgariInterpretationKind.Standard,
    );
    expect(lines).toEqual([{ yaku: Yaku.Ryanpeikou, han: 3 }]);
  });

  it('removes chanta when junchan is present', () => {
    const lines = getYakuLinesAfterExclusions(
      [
        { yaku: Yaku.Junchan, han: 3 },
        { yaku: Yaku.Chanta, han: 2 },
      ],
      AgariInterpretationKind.Standard,
    );
    expect(lines).toEqual([{ yaku: Yaku.Junchan, han: 3 }]);
  });

  it('removes half flush when full flush is present', () => {
    const lines = getYakuLinesAfterExclusions(
      [
        { yaku: Yaku.FullFlush, han: 6 },
        { yaku: Yaku.HalfFlush, han: 3 },
      ],
      AgariInterpretationKind.Standard,
    );
    expect(lines).toEqual([{ yaku: Yaku.FullFlush, han: 6 }]);
  });

  it('keeps only yakuman lines when any yakuman is present', () => {
    const lines = getYakuLinesAfterExclusions(
      [
        { yaku: Yaku.ThirteenOrphans, han: 13 },
        { yaku: Yaku.Riichi, han: 1 },
        { yaku: Yaku.AllSimples, han: 1 },
        { yaku: Yaku.ClosedTsumo, han: 1 },
      ],
      AgariInterpretationKind.ThirteenOrphans,
    );
    expect(lines).toEqual([{ yaku: Yaku.ThirteenOrphans, han: 13 }]);
  });

  it('keeps every yakuman line when several yakuman apply', () => {
    const lines = getYakuLinesAfterExclusions(
      [
        { yaku: Yaku.BigThreeDragons, han: 13 },
        { yaku: Yaku.ThirteenOrphans, han: 13 },
        { yaku: Yaku.Toitoi, han: 2 },
      ],
      AgariInterpretationKind.Standard,
    );
    expect(lines).toEqual([
      { yaku: Yaku.BigThreeDragons, han: 13 },
      { yaku: Yaku.ThirteenOrphans, han: 13 },
    ]);
  });
});
