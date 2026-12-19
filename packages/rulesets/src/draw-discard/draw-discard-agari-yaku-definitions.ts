import { Yaku } from '@paifu/game-protocol';
import type { AgariYakuDefinition } from './yaku/agari-yaku-definition.js';
import { isBakazeYaku } from './yaku/is-bakaze-yaku.js';
import { isChantaYaku } from './yaku/is-chanta-yaku.js';
import { isChiitoitsuYaku } from './yaku/is-chiitoitsu-yaku.js';
import { isChinitsuYaku } from './yaku/is-chinitsu-yaku.js';
import { isHonitsuYaku } from './yaku/is-honitsu-yaku.js';
import { isIipeikouYaku } from './yaku/is-iipeikou-yaku.js';
import { isIppatsuYaku } from './yaku/is-ippatsu-yaku.js';
import { isIttsuuYaku } from './yaku/is-ittsuu-yaku.js';
import { isJikazeYaku } from './yaku/is-jikaze-yaku.js';
import { isJunchanYaku } from './yaku/is-junchan-yaku.js';
import { isKokushiMusouYaku } from './yaku/is-kokushi-musou-yaku.js';
import { isMenzenTsumoYaku } from './yaku/is-menzen-tsumo-yaku.js';
import { isPinfuYaku } from './yaku/is-pinfu-yaku.js';
import { isRiichiYaku } from './yaku/is-riichi-yaku.js';
import { isRyanpeikouYaku } from './yaku/is-ryanpeikou-yaku.js';
import { isSanankouYaku } from './yaku/is-sanankou-yaku.js';
import { isSangenYaku } from './yaku/is-sangen-yaku.js';
import { isSanshokuDoujunYaku } from './yaku/is-sanshoku-doujun-yaku.js';
import { isSanshokuDoukouYaku } from './yaku/is-sanshoku-doukou-yaku.js';
import { isTanyaoYaku } from './yaku/is-tanyao-yaku.js';
import { isToitoiYaku } from './yaku/is-toitoi-yaku.js';

/** Scoring yaku for draw/discard demo — checkers are boolean; han comes from closed/open columns. */
export const DRAW_DISCARD_AGARI_YAKU_DEFINITIONS: readonly AgariYakuDefinition[] = [
  {
    yaku: Yaku.ThirteenOrphans,
    checker: isKokushiMusouYaku,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.SevenPairs,
    checker: isChiitoitsuYaku,
    closedHan: 2,
    openHan: 0,
  },
  {
    yaku: Yaku.Ryanpeikou,
    checker: isRyanpeikouYaku,
    closedHan: 3,
    openHan: 0,
  },
  {
    yaku: Yaku.FullFlush,
    checker: isChinitsuYaku,
    closedHan: 6,
    openHan: 5,
  },
  {
    yaku: Yaku.HalfFlush,
    checker: isHonitsuYaku,
    closedHan: 3,
    openHan: 2,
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
    yaku: Yaku.Straight,
    checker: isIttsuuYaku,
    closedHan: 2,
    openHan: 1,
  },
  {
    yaku: Yaku.MixedTripleSequence,
    checker: isSanshokuDoujunYaku,
    closedHan: 2,
    openHan: 1,
  },
  {
    yaku: Yaku.TripleTriplets,
    checker: isSanshokuDoukouYaku,
    closedHan: 2,
    openHan: 2,
  },
  {
    yaku: Yaku.AllTriplets,
    checker: isToitoiYaku,
    closedHan: 2,
    openHan: 2,
  },
  {
    yaku: Yaku.ThreeConcealedTriplets,
    checker: isSanankouYaku,
    closedHan: 2,
    openHan: 0,
  },
  {
    yaku: Yaku.Pinfu,
    checker: isPinfuYaku,
    closedHan: 1,
    openHan: 0,
  },
  {
    yaku: Yaku.DragonTriplet,
    checker: isSangenYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.SeatWind,
    checker: isJikazeYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.PrevalentWind,
    checker: isBakazeYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.Riichi,
    checker: isRiichiYaku,
    closedHan: 1,
    openHan: 0,
  },
  {
    yaku: Yaku.Ippatsu,
    checker: isIppatsuYaku,
    closedHan: 1,
    openHan: 0,
  },
  {
    yaku: Yaku.ClosedTsumo,
    checker: isMenzenTsumoYaku,
    closedHan: 1,
    openHan: 0,
  },
  {
    yaku: Yaku.AllSimples,
    checker: isTanyaoYaku,
    closedHan: 1,
    openHan: 1,
  },
];
