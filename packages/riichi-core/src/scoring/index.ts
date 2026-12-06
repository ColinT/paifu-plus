/** Scoring primitives; full win pipeline is ruleset-owned via {@link WinScoringPolicy}. */

export { calcFu, isDealerSeatWind, isPinfuShape } from './fu.js';
export {
  buildTilesOnlyYakuContext,
  buildYakuCheckContext,
  concealedScoringTiles,
} from './yaku/context.js';
