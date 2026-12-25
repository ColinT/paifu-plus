import { Yaku } from '@paifu/game-protocol';
import type { AgariYakuDefinition } from '@paifu/riichi-core';
import type { TypedAgariYakuDefinition } from './yaku/agari-yaku-definition.js';
import { isBakazeYaku } from './yaku/is-bakaze-yaku.js';
import { isChankanYaku } from './yaku/is-chankan-yaku.js';
import { isChantaYaku } from './yaku/is-chanta-yaku.js';
import { isChiitoitsuYaku } from './yaku/is-chiitoitsu-yaku.js';
import { isChinitsuYaku } from './yaku/is-chinitsu-yaku.js';
import { isChinroutouYaku } from './yaku/is-chinroutou-yaku.js';
import { isChuurenPoutouYaku } from './yaku/is-chuuren-poutou-yaku.js';
import { isDaisangenYaku } from './yaku/is-daisangen-yaku.js';
import { isDaisuushiiYaku } from './yaku/is-daisuushii-yaku.js';
import { isHonitsuYaku } from './yaku/is-honitsu-yaku.js';
import { isHonroutouYaku } from './yaku/is-honroutou-yaku.js';
import { isIipeikouYaku } from './yaku/is-iipeikou-yaku.js';
import { isIppatsuYaku } from './yaku/is-ippatsu-yaku.js';
import { isIttsuuYaku } from './yaku/is-ittsuu-yaku.js';
import { isJikazeYaku } from './yaku/is-jikaze-yaku.js';
import { isJunchanYaku } from './yaku/is-junchan-yaku.js';
import { isKokushiMusouYaku } from './yaku/is-kokushi-musou-yaku.js';
import { isMenzenTsumoYaku } from './yaku/is-menzen-tsumo-yaku.js';
import { isPinfuYaku } from './yaku/is-pinfu-yaku.js';
import { isDaburiRiichiYaku } from './yaku/is-daburi-riichi-yaku.js';
import { isHaiteiYaku } from './yaku/is-haitei-yaku.js';
import { isHouteiYaku } from './yaku/is-houtei-yaku.js';
import { isOpenRiichiYaku } from './yaku/is-open-riichi-yaku.js';
import { isRiichiYaku } from './yaku/is-riichi-yaku.js';
import { isRinshanYaku } from './yaku/is-rinshan-yaku.js';
import { isRyanpeikouYaku } from './yaku/is-ryanpeikou-yaku.js';
import { isRyuiisouYaku } from './yaku/is-ryuiisou-yaku.js';
import { isSanankouYaku } from './yaku/is-sanankou-yaku.js';
import { isSangenYaku } from './yaku/is-sangen-yaku.js';
import { isSankantsuYaku } from './yaku/is-sankantsu-yaku.js';
import { isSanshokuDoujunYaku } from './yaku/is-sanshoku-doujun-yaku.js';
import { isSanshokuDoukouYaku } from './yaku/is-sanshoku-doukou-yaku.js';
import { isShousangenYaku } from './yaku/is-shousangen-yaku.js';
import { isShousuushiiYaku } from './yaku/is-shousuushii-yaku.js';
import { isSuuankouYaku } from './yaku/is-suuankou-yaku.js';
import { isSuukantsuYaku } from './yaku/is-suukantsu-yaku.js';
import { isTanyaoYaku } from './yaku/is-tanyao-yaku.js';
import { isToitoiYaku } from './yaku/is-toitoi-yaku.js';
import { isTsuuiisouYaku } from './yaku/is-tsuuiisou-yaku.js';

/** Scoring yaku for draw/discard demo — checkers are boolean; han comes from closed/open columns. */
const DRAW_DISCARD_AGARI_YAKU_DEFINITIONS_TYPED = [
  {
    yaku: Yaku.ThirteenOrphans,
    checker: isKokushiMusouYaku,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.NineGates,
    checker: isChuurenPoutouYaku,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.FourConcealedTriplets,
    checker: isSuuankouYaku,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.FourQuads,
    checker: isSuukantsuYaku,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.BigThreeDragons,
    checker: isDaisangenYaku,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.BigFourWinds,
    checker: isDaisuushiiYaku,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.LittleFourWinds,
    checker: isShousuushiiYaku,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.AllHonors,
    checker: isTsuuiisouYaku,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.AllGreen,
    checker: isRyuiisouYaku,
    closedHan: 13,
    openHan: 0,
  },
  {
    yaku: Yaku.AllTerminals,
    checker: isChinroutouYaku,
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
    yaku: Yaku.LittleThreeDragons,
    checker: isShousangenYaku,
    closedHan: 2,
    openHan: 0,
  },
  {
    yaku: Yaku.AllTerminalsAndHonors,
    checker: isHonroutouYaku,
    closedHan: 2,
    openHan: 2,
  },
  {
    yaku: Yaku.ThreeQuads,
    checker: isSankantsuYaku,
    closedHan: 2,
    openHan: 2,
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
    yaku: Yaku.DoubleRiichi,
    checker: isDaburiRiichiYaku,
    closedHan: 2,
    openHan: 0,
  },
  {
    yaku: Yaku.OpenRiichi,
    checker: isOpenRiichiYaku,
    closedHan: 1,
    openHan: 1,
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
    yaku: Yaku.Haitei,
    checker: isHaiteiYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.Houtei,
    checker: isHouteiYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.Rinshan,
    checker: isRinshanYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.Chankan,
    checker: isChankanYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.AllSimples,
    checker: isTanyaoYaku,
    closedHan: 1,
    openHan: 1,
  },
] as const satisfies readonly TypedAgariYakuDefinition[];

export const DRAW_DISCARD_AGARI_YAKU_DEFINITIONS: readonly AgariYakuDefinition[] =
  DRAW_DISCARD_AGARI_YAKU_DEFINITIONS_TYPED as readonly AgariYakuDefinition[];
