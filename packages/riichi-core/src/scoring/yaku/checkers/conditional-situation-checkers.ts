import { Yaku } from '@paifu/game-protocol';
import type { ConditionalYakuChecker } from '../conditional-yaku-checker.js';
import type { ConditionalYakuContext, WinMatchContext } from '../conditional-yaku-context.js';
import {
  isChankanWin,
  isDoubleRiichi,
  isHaitei,
  isHoutei,
  isRinshanWin,
  winnerPlayer,
} from '../../win-situation.js';

function withMatch(
  conditionalContext: ConditionalYakuContext,
  fromMatch: (match: WinMatchContext) => number,
  fromWinFlags: () => number,
): number {
  return conditionalContext.match ? fromMatch(conditionalContext.match) : fromWinFlags();
}

export const conditionalRiichiChecker: ConditionalYakuChecker = {
  yaku: Yaku.Riichi,
  matchCount(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => {
        const player = winnerPlayer(match);
        if (player.openRiichi || !player.riichi || isDoubleRiichi(match)) return 0;
        return 1;
      },
      () => (winContext.riichi && !winContext.doubleRiichi ? 1 : 0),
    );
  },
};

export const conditionalDoubleRiichiChecker: ConditionalYakuChecker = {
  yaku: Yaku.DoubleRiichi,
  matchCount(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => (isDoubleRiichi(match) ? 1 : 0),
      () => (winContext.doubleRiichi ? 1 : 0),
    );
  },
};

export const conditionalIppatsuChecker: ConditionalYakuChecker = {
  yaku: Yaku.Ippatsu,
  matchCount(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => (winnerPlayer(match).ippatsu ? 1 : 0),
      () => (winContext.ippatsu ? 1 : 0),
    );
  },
};

export const conditionalClosedTsumoChecker: ConditionalYakuChecker = {
  yaku: Yaku.ClosedTsumo,
  matchCount(conditionalContext) {
    const { winContext, yakuCheckContext } = conditionalContext;
    if (!yakuCheckContext.menzen || !winContext.isTsumo) return 0;
    return 1;
  },
};

export const conditionalHaiteiChecker: ConditionalYakuChecker = {
  yaku: Yaku.Haitei,
  matchCount(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => (isHaitei(match, winContext.isTsumo) && winContext.isTsumo ? 1 : 0),
      () => (winContext.haitei && winContext.isTsumo ? 1 : 0),
    );
  },
};

export const conditionalHouteiChecker: ConditionalYakuChecker = {
  yaku: Yaku.Houtei,
  matchCount(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => (isHoutei(match, winContext.isTsumo) && !winContext.isTsumo ? 1 : 0),
      () => {
        if (winContext.houtei && !winContext.isTsumo) return 1;
        if (winContext.haitei && !winContext.isTsumo) return 1;
        return 0;
      },
    );
  },
};

export const conditionalRinshanChecker: ConditionalYakuChecker = {
  yaku: Yaku.Rinshan,
  matchCount(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => (isRinshanWin(match) ? 1 : 0),
      () => (winContext.rinshan ? 1 : 0),
    );
  },
};

export const conditionalChankanChecker: ConditionalYakuChecker = {
  yaku: Yaku.Chankan,
  matchCount(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => (isChankanWin(match, winContext.isTsumo) ? 1 : 0),
      () => (winContext.chankan ? 1 : 0),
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
