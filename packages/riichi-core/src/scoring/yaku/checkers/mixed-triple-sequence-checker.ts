import { Yaku } from '@paifu/game-protocol';
import { hasSanshokuSequences } from '../patterns.js';
import type { YakuChecker } from '../yaku-checker.js';

export const mixedTripleSequenceChecker: YakuChecker = {
  yaku: Yaku.MixedTripleSequence,
  matchCount({ sequences }) {
    return hasSanshokuSequences(sequences) ? 1 : 0;
  },
};
