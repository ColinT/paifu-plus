/** Scoring primitives; full win pipeline is ruleset-owned via {@link WinScoringPolicy}. */

export { isDealerSeatWind } from './dealer-seat.js';
export type { FuCalcContext, FuScoringPolicy } from './fu-scoring-policy.js';
export {
  buildTilesOnlyYakuContext,
  buildYakuCheckContext,
  concealedScoringTiles,
} from './yaku/context.js';
