import { Yaku } from '@paifu/game-protocol';
import type { AgariYakuDefinition } from './yaku/agari-yaku-definition.js';
import { isAllSimplesYaku } from './yaku/is-all-simples-yaku.js';
import { isAllTripletsYaku } from './yaku/is-all-triplets-yaku.js';
import { isChantaYaku } from './yaku/is-chanta-yaku.js';
import { isClosedTsumoAgariShape } from './yaku/is-closed-tsumo-yaku.js';
import { isDragonTripletYaku } from './yaku/is-dragon-triplet-yaku.js';
import { isFullFlushYaku } from './yaku/is-full-flush-yaku.js';
import { isHalfFlushYaku } from './yaku/is-half-flush-yaku.js';
import { isIipeikouYaku } from './yaku/is-iipeikou-yaku.js';
import { isIppatsuYaku } from './yaku/is-ippatsu-yaku.js';
import { isJunchanYaku } from './yaku/is-junchan-yaku.js';
import { isKokushiMusouYaku } from './yaku/is-kokushi-musou-yaku.js';
import { isMixedTripleSequenceYaku } from './yaku/is-mixed-triple-sequence-yaku.js';
import { isPinfuYaku } from './yaku/is-pinfu-yaku.js';
import { isPrevalentWindYaku } from './yaku/is-prevalent-wind-yaku.js';
import { isRiichiYaku } from './yaku/is-riichi-yaku.js';
import { isRyanpeikouYaku } from './yaku/is-ryanpeikou-yaku.js';
import { isSeatWindYaku } from './yaku/is-seat-wind-yaku.js';
import { isSevenPairsYaku } from './yaku/is-seven-pairs-yaku.js';
import { isStraightYaku } from './yaku/is-straight-yaku.js';
import { isThreeConcealedTripletsYaku } from './yaku/is-three-concealed-triplets-yaku.js';
import { isTripleTripletsYaku } from './yaku/is-triple-triplets-yaku.js';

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
    checker: isSevenPairsYaku,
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
    checker: isFullFlushYaku,
    closedHan: 6,
    openHan: 5,
  },
  {
    yaku: Yaku.HalfFlush,
    checker: isHalfFlushYaku,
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
    checker: isStraightYaku,
    closedHan: 2,
    openHan: 1,
  },
  {
    yaku: Yaku.MixedTripleSequence,
    checker: isMixedTripleSequenceYaku,
    closedHan: 2,
    openHan: 1,
  },
  {
    yaku: Yaku.TripleTriplets,
    checker: isTripleTripletsYaku,
    closedHan: 2,
    openHan: 2,
  },
  {
    yaku: Yaku.AllTriplets,
    checker: isAllTripletsYaku,
    closedHan: 2,
    openHan: 2,
  },
  {
    yaku: Yaku.ThreeConcealedTriplets,
    checker: isThreeConcealedTripletsYaku,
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
    checker: isDragonTripletYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.SeatWind,
    checker: isSeatWindYaku,
    closedHan: 1,
    openHan: 1,
  },
  {
    yaku: Yaku.PrevalentWind,
    checker: isPrevalentWindYaku,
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
