import { honorCheckers } from './yaku/checkers/honor-checkers.js';
import { meldPatternCheckers } from './yaku/checkers/meld-checkers.js';
import { sevenPairsChecker, shapeCheckers } from './yaku/checkers/shape-checkers.js';
import { situationCheckers } from './yaku/checkers/situation-checkers.js';
import { tanyaoCheckers } from './yaku/checkers/tanyao-checker.js';
import {
  halfFlushChecker,
  fullFlushChecker,
  terminalSuitCheckers,
} from './yaku/checkers/terminal-suit-checkers.js';
import { yakumanCheckers } from './yaku/checkers/yakuman-checkers.js';
import type { YakuChecker } from './yaku/yaku-checker.js';

/** Default checker sets rulesets may reuse or replace. */
export const standardRiichiYakuCheckers: readonly YakuChecker[] = [
  ...situationCheckers,
  ...tanyaoCheckers,
  ...honorCheckers,
  ...shapeCheckers,
  ...meldPatternCheckers,
  ...terminalSuitCheckers,
];

export { yakumanCheckers };

/** Yaku detectable on chiitoitsu without a standard 4-set decomposition. */
export const chiitoitsuHandCheckers: readonly YakuChecker[] = [
  sevenPairsChecker,
  ...situationCheckers,
  ...tanyaoCheckers,
  halfFlushChecker,
  fullFlushChecker,
];
