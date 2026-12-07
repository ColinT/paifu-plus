import type { Yaku } from '@paifu/game-protocol';
import type { YakuLine } from './types.js';
import type { YakuCheckContext } from './yaku/context.js';
import type {
  ConditionalYakuDetector,
  YakuDetector,
  YakuDetectorId,
} from './yaku/yaku-detector.js';

export interface YakuScoringPolicy {
  readonly standardDetectors: readonly YakuDetector[];
  readonly yakumanDetectors: readonly YakuDetector[];
  readonly conditionalDetectors: readonly ConditionalYakuDetector[];
  readonly conditionalYakumanDetectors?: readonly ConditionalYakuDetector[];
  readonly chiitoitsuDetectors: readonly YakuDetector[];

  composeStandardLines(matched: readonly YakuDetectorId[], ctx: YakuCheckContext): YakuLine[];
  composeYakuman(
    matched: readonly YakuDetectorId[],
    ctx: YakuCheckContext,
    conditionalMatched: readonly YakuDetectorId[],
  ): { lines: YakuLine[]; yakumanCount: number };
  composeConditionalLines(
    conditionalMatched: readonly YakuDetectorId[],
    ctx: YakuCheckContext,
  ): YakuLine[];

  hanFor(yaku: Yaku, context: YakuCheckContext): number;
  countsAsYakuman(yaku: Yaku): boolean;
}
