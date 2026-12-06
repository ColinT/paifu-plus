import type { YakuScoringPolicy } from '../yaku-scoring-policy.js';
import type { YakuLine } from '../types.js';
import type { WinContext } from '../types.js';
import { buildConditionalYakuContext } from './conditional-yaku-context.js';
import { buildYakuCheckContext } from './context.js';
import { matchedConditionalDetectorIds, matchedDetectorIds } from './yaku-detector.js';
import type { ParsedHand } from './parsed-hand.js';
import type { YakuDetector } from './yaku-detector.js';

export function detectYaku(
  parsed: ParsedHand,
  winContext: WinContext,
  menzen: boolean,
  scoring: YakuScoringPolicy,
): { lines: YakuLine[]; yakuman: number } {
  const yakuCheckContext = buildYakuCheckContext(parsed, winContext, menzen);
  return detectYakuFromContext(yakuCheckContext, winContext, scoring);
}

export function detectYakuFromContext(
  yakuCheckContext: ReturnType<typeof buildYakuCheckContext>,
  winContext: WinContext,
  scoring: YakuScoringPolicy,
  options?: { readonly standardDetectors?: readonly YakuDetector[] },
): { lines: YakuLine[]; yakuman: number } {
  const match = winContext.match ?? null;
  const conditionalContext = buildConditionalYakuContext(yakuCheckContext, match);

  const yakumanMatched = matchedDetectorIds(scoring.yakumanDetectors, yakuCheckContext);
  const conditionalYakumanMatched = matchedConditionalDetectorIds(
    scoring.conditionalYakumanDetectors ?? [],
    conditionalContext,
  );

  if (yakumanMatched.length > 0 || conditionalYakumanMatched.length > 0) {
    const { lines, yakumanCount } = scoring.composeYakuman(
      yakumanMatched,
      yakuCheckContext,
      conditionalYakumanMatched,
    );
    return { lines, yakuman: yakumanCount };
  }

  const conditionalMatched = matchedConditionalDetectorIds(
    scoring.conditionalDetectors,
    conditionalContext,
  );
  const standardList = options?.standardDetectors ?? scoring.standardDetectors;
  const standardMatched = matchedDetectorIds(standardList, yakuCheckContext);

  const situationalLines = scoring.composeConditionalLines(conditionalMatched, yakuCheckContext);
  const shapeLines = scoring.composeStandardLines(standardMatched, yakuCheckContext);

  return {
    lines: [...situationalLines, ...shapeLines],
    yakuman: 0,
  };
}
