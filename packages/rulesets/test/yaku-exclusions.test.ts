import { describe, expect, it } from 'vitest';
import { Yaku } from '@paifu/game-protocol';
import { AgariInterpretationKind } from '../src/draw-discard/agari/agari-interpretation-kind.js';
import { applyYakuExclusions } from '../src/draw-discard/yaku/apply-yaku-exclusions.js';

describe('applyYakuExclusions', () => {
  it('removes iipeikou when ryanpeikou is present', () => {
    const lines = applyYakuExclusions(
      [
        { yaku: Yaku.Ryanpeikou, han: 3 },
        { yaku: Yaku.Iipeikou, han: 1 },
      ],
      AgariInterpretationKind.Standard,
    );
    expect(lines).toEqual([{ yaku: Yaku.Ryanpeikou, han: 3 }]);
  });

  it('removes chanta when junchan is present', () => {
    const lines = applyYakuExclusions(
      [
        { yaku: Yaku.Junchan, han: 3 },
        { yaku: Yaku.Chanta, han: 2 },
      ],
      AgariInterpretationKind.Standard,
    );
    expect(lines).toEqual([{ yaku: Yaku.Junchan, han: 3 }]);
  });
});
