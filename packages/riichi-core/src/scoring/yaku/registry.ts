import { honorCheckers } from './checkers/honor-checkers.js';
import { meldPatternCheckers } from './checkers/meld-checkers.js';
import { shapeCheckers } from './checkers/shape-checkers.js';
import { situationCheckers } from './checkers/situation-checkers.js';
import { TanyaoChecker } from './checkers/tanyao-checker.js';
import { terminalSuitCheckers } from './checkers/terminal-suit-checkers.js';
import { yakumanCheckers } from './checkers/yakuman-checkers.js';
import type { YakuChecker } from './yaku-checker.js';

export const standardYakuCheckers: readonly YakuChecker[] = [
  ...situationCheckers,
  new TanyaoChecker(),
  ...honorCheckers,
  ...shapeCheckers,
  ...meldPatternCheckers,
  ...terminalSuitCheckers,
];

export { yakumanCheckers };
