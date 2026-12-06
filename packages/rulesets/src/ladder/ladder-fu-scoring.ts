import { createStandardRiichiFuScoring } from '../riichi/standard-riichi-fu-scoring.js';
import { ladderScoringOptions } from './ladder-scoring-options.js';

export const ladderFuScoring = createStandardRiichiFuScoring({
  doubleWindPairFu: ladderScoringOptions.doubleWindPairFu,
});
