import { SetKind } from '../../set-kind.js';
import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';

export const threeQuadsChecker: YakuChecker = {
  yaku: Yaku.ThreeQuads,
  matchCount({ parsed }) {
    return parsed.sets.filter((set) => set.kind === SetKind.Kan).length === 3 ? 1 : 0;
  },
};
