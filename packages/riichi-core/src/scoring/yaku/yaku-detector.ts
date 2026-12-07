import type { Yaku } from '@paifu/game-protocol';
import type { YakuCheckContext } from './context.js';
import type { ConditionalYakuContext } from './conditional-yaku-context.js';

export type YakuDetectorId = string;

export interface YakuDetector {
  readonly id: YakuDetectorId;
  readonly yaku: Yaku;
  matches(context: YakuCheckContext): boolean;
}

export interface ConditionalYakuDetector {
  readonly id: YakuDetectorId;
  readonly yaku: Yaku;
  matches(context: ConditionalYakuContext): boolean;
}

export function matchedDetectorIds(
  detectors: readonly YakuDetector[],
  context: YakuCheckContext,
): YakuDetectorId[] {
  const ids: YakuDetectorId[] = [];
  for (const detector of detectors) {
    if (detector.matches(context)) ids.push(detector.id);
  }
  return ids;
}

export function matchedConditionalDetectorIds(
  detectors: readonly ConditionalYakuDetector[],
  context: ConditionalYakuContext,
): YakuDetectorId[] {
  const ids: YakuDetectorId[] = [];
  for (const detector of detectors) {
    if (detector.matches(context)) ids.push(detector.id);
  }
  return ids;
}
