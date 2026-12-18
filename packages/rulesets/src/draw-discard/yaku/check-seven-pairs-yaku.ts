import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariYakuCheckerForKind } from './agari-yaku-checker.js';

export const checkSevenPairsYaku: AgariYakuCheckerForKind<AgariInterpretationKind.SevenPairs> = (
  _context,
  _interpretation,
): boolean => {
  return true;
};
