import type { Yaku } from '@paifu/game-protocol';
import type { HandTile } from '../agari/hand-tile.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export type AgariYakuDefinition = {
  readonly yaku: Yaku;
  readonly checker: (
    handTiles: readonly HandTile[],
    ruleset: DrawDiscardRuleset,
    context: AgariYakuContext,
  ) => boolean;
  readonly closedHan: number;
  readonly openHan: number;
};
