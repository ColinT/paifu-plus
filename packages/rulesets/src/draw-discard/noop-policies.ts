import { Yaku } from '@paifu/game-protocol';
import type { FuScoringPolicy, WinScoringPolicy, YakuScoringPolicy } from '@paifu/riichi-core';

export const noopYakuScoring: YakuScoringPolicy = {
  standardDetectors: [],
  yakumanDetectors: [],
  conditionalDetectors: [],
  chiitoitsuDetectors: [],
  composeStandardLines: () => [],
  composeYakuman: () => ({ lines: [], yakumanCount: 0 }),
  composeConditionalLines: () => [],
  hanFor: () => 0,
  countsAsYakuman: () => false,
};

export const noopWinScoring: WinScoringPolicy = {
  limitBase: () => ({ base: 0, kind: null }),
  formatScoreText: () => '',
  scoreWin: () => ({
    valid: false,
    yaku: [],
    yakuman: 0,
    han: 0,
    fu: 0,
    base: 0,
    limitKind: null,
    text: 'wins disabled',
  }),
};

export const noopFuScoring: FuScoringPolicy = {
  fuForStandardHand: () => 0,
  fuForChiitoitsu: () => 0,
  isPinfuFuShape: () => false,
};
