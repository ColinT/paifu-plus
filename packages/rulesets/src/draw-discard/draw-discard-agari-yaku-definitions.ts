import { Yaku } from '@paifu/game-protocol';
import type { AgariYakuDefinition } from './yaku/agari-yaku-definition.js';
import { checkAllSimplesYaku } from './yaku/check-all-simples-yaku.js';
import { checkChantaYaku } from './yaku/check-chanta-yaku.js';
import { checkClosedTsumoYaku } from './yaku/check-closed-tsumo-yaku.js';
import { checkIipeikouYaku } from './yaku/check-iipeikou-yaku.js';
import { checkJunchanYaku } from './yaku/check-junchan-yaku.js';
import { checkRyanpeikouYaku } from './yaku/check-ryanpeikou-yaku.js';
import { checkSevenPairsYaku } from './yaku/check-seven-pairs-yaku.js';
import { checkThirteenOrphansYaku } from './yaku/check-thirteen-orphans-yaku.js';

/** Scoring yaku for draw/discard demo — checkers are boolean; han comes from closed/open columns. */
export const DRAW_DISCARD_AGARI_YAKU_DEFINITIONS: readonly AgariYakuDefinition[] = [
  {
    yaku: Yaku.ThirteenOrphans,
    checker: checkThirteenOrphansYaku,
    closedHan: 13,
    openHan: 13,
  },
  {
    yaku: Yaku.SevenPairs,
    checker: checkSevenPairsYaku,
    closedHan: 2,
    openHan: 2,
  },
  {
    yaku: Yaku.Ryanpeikou,
    checker: checkRyanpeikouYaku,
    closedHan: 3,
    openHan: 3,
  },
  {
    yaku: Yaku.Iipeikou,
    checker: checkIipeikouYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.Junchan,
    checker: checkJunchanYaku,
    closedHan: 3,
    openHan: 2,
  },
  {
    yaku: Yaku.Chanta,
    checker: checkChantaYaku,
    closedHan: 2,
    openHan: 1,
  },
  {
    yaku: Yaku.ClosedTsumo,
    checker: checkClosedTsumoYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.AllSimples,
    checker: checkAllSimplesYaku,
    closedHan: 1,
    openHan: 1,
  },
];
