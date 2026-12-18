import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariYakuCheckerForKind } from './agari-yaku-checker.js';

export const checkThirteenOrphansYaku: AgariYakuCheckerForKind<
  AgariInterpretationKind.ThirteenOrphans
> = (_context, _interpretation): boolean => {
  return true;
};
