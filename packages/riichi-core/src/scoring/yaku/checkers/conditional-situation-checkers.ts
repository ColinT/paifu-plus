import { Yaku } from '@paifu/game-protocol';
import type { ConditionalYakuChecker } from '../conditional-yaku-checker.js';
import {
  isChankanWin,
  isDoubleRiichi,
  isHaitei,
  isHoutei,
  isRinshanWin,
  winnerPlayer,
} from '../../win-situation.js';

function withMatch<T>(
  ctx: Parameters<ConditionalYakuChecker['matchCount']>[0],
  fromMatch: (match: NonNullable<typeof ctx.match>) => number,
  fromWin: () => number,
): number {
  return ctx.match ? fromMatch(ctx.match) : fromWin();
}

export const conditionalRiichiChecker: ConditionalYakuChecker = {
  yaku: Yaku.Riichi,
  matchCount(ctx) {
    return withMatch(
      ctx,
      (match) => {
        const player = winnerPlayer(match);
        if (player.openRiichi || !player.riichi || isDoubleRiichi(match)) return 0;
        return 1;
      },
      () => (ctx.win.riichi && !ctx.win.doubleRiichi ? 1 : 0),
    );
  },
};

export const conditionalDoubleRiichiChecker: ConditionalYakuChecker = {
  yaku: Yaku.DoubleRiichi,
  matchCount(ctx) {
    return withMatch(
      ctx,
      (match) => (isDoubleRiichi(match) ? 1 : 0),
      () => (ctx.win.doubleRiichi ? 1 : 0),
    );
  },
};

export const conditionalIppatsuChecker: ConditionalYakuChecker = {
  yaku: Yaku.Ippatsu,
  matchCount(ctx) {
    return withMatch(
      ctx,
      (match) => (winnerPlayer(match).ippatsu ? 1 : 0),
      () => (ctx.win.ippatsu ? 1 : 0),
    );
  },
};

export const conditionalClosedTsumoChecker: ConditionalYakuChecker = {
  yaku: Yaku.ClosedTsumo,
  matchCount(ctx) {
    if (!ctx.hand.menzen || !ctx.win.isTsumo) return 0;
    return 1;
  },
};

export const conditionalHaiteiChecker: ConditionalYakuChecker = {
  yaku: Yaku.Haitei,
  matchCount(ctx) {
    return withMatch(
      ctx,
      (match) => (isHaitei(match, ctx.win.isTsumo) && ctx.win.isTsumo ? 1 : 0),
      () => (ctx.win.haitei && ctx.win.isTsumo ? 1 : 0),
    );
  },
};

export const conditionalHouteiChecker: ConditionalYakuChecker = {
  yaku: Yaku.Houtei,
  matchCount(ctx) {
    return withMatch(
      ctx,
      (match) => (isHoutei(match, ctx.win.isTsumo) && !ctx.win.isTsumo ? 1 : 0),
      () => {
        if (ctx.win.houtei && !ctx.win.isTsumo) return 1;
        if (ctx.win.haitei && !ctx.win.isTsumo) return 1;
        return 0;
      },
    );
  },
};

export const conditionalRinshanChecker: ConditionalYakuChecker = {
  yaku: Yaku.Rinshan,
  matchCount(ctx) {
    return withMatch(
      ctx,
      (match) => (isRinshanWin(match) ? 1 : 0),
      () => (ctx.win.rinshan ? 1 : 0),
    );
  },
};

export const conditionalChankanChecker: ConditionalYakuChecker = {
  yaku: Yaku.Chankan,
  matchCount(ctx) {
    return withMatch(
      ctx,
      (match) => (isChankanWin(match, ctx.win.isTsumo) ? 1 : 0),
      () => (ctx.win.chankan ? 1 : 0),
    );
  },
};

export const standardConditionalSituationCheckers: readonly ConditionalYakuChecker[] = [
  conditionalRiichiChecker,
  conditionalDoubleRiichiChecker,
  conditionalIppatsuChecker,
  conditionalClosedTsumoChecker,
  conditionalHaiteiChecker,
  conditionalHouteiChecker,
  conditionalRinshanChecker,
  conditionalChankanChecker,
];
