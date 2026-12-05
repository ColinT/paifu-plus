import type { Yaku } from '@paifu/game-protocol';
import type { YakuCheckContext } from './context.js';

/** Detects a single yaku kind; returns how many times it applies (0 = absent). */
export interface YakuChecker {
  readonly yaku: Yaku;
  matchCount(context: YakuCheckContext): number;
}
