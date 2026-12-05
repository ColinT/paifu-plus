import { isTerminalOrHonorScoringTile } from '../../scoring-tile.js';
import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';

export const tanyaoChecker: YakuChecker = {
  yaku: Yaku.AllSimples,
  matchCount({ tiles, open, win }) {
    if (!tiles.every((tile) => !isTerminalOrHonorScoringTile(tile))) return 0;
    if (open && win.rules.kuitan === false) return 0;
    return 1;
  },
};

export const tanyaoCheckers: readonly YakuChecker[] = [tanyaoChecker];
