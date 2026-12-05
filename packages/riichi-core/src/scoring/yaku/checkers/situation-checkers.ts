import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';

export const riichiChecker: YakuChecker = {
  yaku: Yaku.Riichi,
  matchCount({ win }) {
    return win.riichi && !win.doubleRiichi ? 1 : 0;
  },
};

export const doubleRiichiChecker: YakuChecker = {
  yaku: Yaku.DoubleRiichi,
  matchCount({ win }) {
    return win.doubleRiichi ? 1 : 0;
  },
};

export const ippatsuChecker: YakuChecker = {
  yaku: Yaku.Ippatsu,
  matchCount({ win }) {
    return win.ippatsu ? 1 : 0;
  },
};

export const closedTsumoChecker: YakuChecker = {
  yaku: Yaku.ClosedTsumo,
  matchCount({ menzen, win }) {
    return menzen && win.isTsumo ? 1 : 0;
  },
};

export const haiteiChecker: YakuChecker = {
  yaku: Yaku.Haitei,
  matchCount({ win }) {
    return win.haitei && win.isTsumo ? 1 : 0;
  },
};

export const houteiChecker: YakuChecker = {
  yaku: Yaku.Houtei,
  matchCount({ win }) {
    return (win.houtei && !win.isTsumo) || (win.haitei && !win.isTsumo) ? 1 : 0;
  },
};

export const rinshanChecker: YakuChecker = {
  yaku: Yaku.Rinshan,
  matchCount({ win }) {
    return win.rinshan ? 1 : 0;
  },
};

export const chankanChecker: YakuChecker = {
  yaku: Yaku.Chankan,
  matchCount({ win }) {
    return win.chankan ? 1 : 0;
  },
};

export const situationCheckers: readonly YakuChecker[] = [
  riichiChecker,
  doubleRiichiChecker,
  ippatsuChecker,
  closedTsumoChecker,
  haiteiChecker,
  houteiChecker,
  rinshanChecker,
  chankanChecker,
];
