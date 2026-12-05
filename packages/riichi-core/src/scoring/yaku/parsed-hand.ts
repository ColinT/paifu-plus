import type { FullSet, WaitType } from '../types.js';

/** Four melds + pair decomposition passed into yaku detection. */
export type ParsedHand = {
  readonly sets: readonly FullSet[];
  readonly pair: number;
  readonly waitType: WaitType;
  readonly winningTile: number;
};
