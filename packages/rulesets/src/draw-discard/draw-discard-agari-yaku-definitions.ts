import { Yaku } from '@paifu/game-protocol';
import type { AgariYakuDefinition } from './yaku/agari-yaku-definition.js';
import { isAllSimplesYaku } from './yaku/is-all-simples-yaku.js';
import { isChantaYaku } from './yaku/is-chanta-yaku.js';
import { isClosedTsumoAgariShape } from './yaku/is-closed-tsumo-yaku.js';
import { isIipeikouYaku } from './yaku/is-iipeikou-yaku.js';
import { isJunchanYaku } from './yaku/is-junchan-yaku.js';
import { isRyanpeikouYakuForAgariInterpretation } from './yaku/is-ryanpeikou-yaku-for-agari-interpretation.js';
import { isSevenPairsYaku } from './yaku/is-seven-pairs-yaku.js';
import { isKokushiMusouYakuForAgariInterpretation } from './yaku/is-kokushi-musou-yaku-for-agari-interpretation.js';

/** Scoring yaku for draw/discard demo — checkers are boolean; han comes from closed/open columns. */
export const DRAW_DISCARD_AGARI_YAKU_DEFINITIONS: readonly AgariYakuDefinition[] = [
  {
    yaku: Yaku.ThirteenOrphans,
    checker: isKokushiMusouYakuForAgariInterpretation,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.SevenPairs,
    checker: isSevenPairsYaku,
    closedHan: 2,
    openHan: 0,
  },
  {
    yaku: Yaku.Ryanpeikou,
    checker: isRyanpeikouYakuForAgariInterpretation,
    closedHan: 3,
    openHan: 0,
  },
  {
    yaku: Yaku.Iipeikou,
    checker: isIipeikouYaku,
    closedHan: 1,
    openHan: 0,
  },
  {
    yaku: Yaku.Junchan,
    checker: isJunchanYaku,
    closedHan: 3,
    openHan: 2,
  },
  {
    yaku: Yaku.Chanta,
    checker: isChantaYaku,
    closedHan: 2,
    openHan: 1,
  },
  {
    yaku: Yaku.ClosedTsumo,
    checker: isClosedTsumoAgariShape,
    closedHan: 1,
    openHan: 0,
  },
  {
    yaku: Yaku.AllSimples,
    checker: isAllSimplesYaku,
    closedHan: 1,
    openHan: 1,
  },
];
