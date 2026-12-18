import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariYakuCheckerForKind } from './agari-yaku-checker.js';

export const checkSevenPairsYaku: AgariYakuCheckerForKind<AgariInterpretationKind.SevenPairs> = (
  _context,
  _interpretation,
): HandEndYakuLine | null => {
  return { yaku: Yaku.SevenPairs, han: 2 };
};
