import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';

export const mixedTripleSequenceChecker: YakuChecker = {
  yaku: Yaku.MixedTripleSequence,
  matchCount({ sequences, shape }) {
    return shape.hasSanshokuSequences(sequences) ? 1 : 0;
  },
};
