import type { YakuChecker } from '../yaku-checker.js';
import { mixedTripleSequenceChecker } from './mixed-triple-sequence-checker.js';
import { straightChecker } from './straight-checker.js';
import { threeConcealedTripletsChecker } from './three-concealed-triplets-checker.js';
import { threeQuadsChecker } from './three-quads-checker.js';
import { tripleTripletsChecker } from './triple-triplets-checker.js';

/** Cross-suit meld layout yaku (sanshoku, ittsuu, concealed triplet / kan counts). */
export const meldLayoutCheckers: readonly YakuChecker[] = [
  mixedTripleSequenceChecker,
  tripleTripletsChecker,
  straightChecker,
  threeConcealedTripletsChecker,
  threeQuadsChecker,
];
