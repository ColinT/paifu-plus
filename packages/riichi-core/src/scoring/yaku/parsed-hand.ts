import type { FullSet, WaitType } from '../types.js';
import type { ScoringTile } from '../scoring-tile.js';

/** Four melds + pair decomposition passed into yaku detection. */
export type ParsedHand = {
  readonly sets: readonly FullSet[];
  readonly pair: ScoringTile;
  readonly waitType: WaitType;
  readonly winningTile: ScoringTile;
};
