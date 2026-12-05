import { honorCheckers } from './yaku/checkers/honor-checkers.js';
import { meldLayoutCheckers } from './yaku/checkers/meld-layout-checkers.js';
import { sevenPairsChecker, shapeCheckers } from './yaku/checkers/shape-checkers.js';
import { tanyaoCheckers } from './yaku/checkers/tanyao-checker.js';
import {
  halfFlushChecker,
  fullFlushChecker,
  terminalSuitCheckers,
} from './yaku/checkers/terminal-suit-checkers.js';
import { yakumanCheckers } from './yaku/checkers/yakuman-checkers.js';
import { standardConditionalSituationCheckers } from './yaku/checkers/conditional-situation-checkers.js';
import type { YakuChecker } from './yaku/yaku-checker.js';
import type { ConditionalYakuChecker } from './yaku/conditional-yaku-checker.js';

/** Hand-shape yaku only; situational yaku live in {@link standardConditionalSituationCheckers}. */
export const standardRiichiYakuCheckers: readonly YakuChecker[] = [
  ...tanyaoCheckers,
  ...honorCheckers,
  ...shapeCheckers,
  ...meldLayoutCheckers,
  ...terminalSuitCheckers,
];

export { yakumanCheckers, standardConditionalSituationCheckers };
export type { ConditionalYakuChecker };

/** Yaku detectable on chiitoitsu without a standard 4-set decomposition. */
export const chiitoitsuHandCheckers: readonly YakuChecker[] = [
  sevenPairsChecker,
  ...tanyaoCheckers,
  halfFlushChecker,
  fullFlushChecker,
];
