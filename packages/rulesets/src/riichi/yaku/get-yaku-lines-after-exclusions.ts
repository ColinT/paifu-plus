import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { isYakumanYaku } from './yakuman-yaku.js';

type YakuExclusionRule = {
  readonly ifPresent: Yaku;
  readonly remove: Yaku;
};

const YAKU_EXCLUSION_RULES: readonly YakuExclusionRule[] = [
  { ifPresent: Yaku.Ryanpeikou, remove: Yaku.SevenPairs },
  { ifPresent: Yaku.Ryanpeikou, remove: Yaku.Iipeikou },
  { ifPresent: Yaku.Junchan, remove: Yaku.Chanta },
  { ifPresent: Yaku.FullFlush, remove: Yaku.HalfFlush },
  { ifPresent: Yaku.BigThreeDragons, remove: Yaku.LittleThreeDragons },
  { ifPresent: Yaku.BigFourWinds, remove: Yaku.LittleFourWinds },
  { ifPresent: Yaku.NineGates, remove: Yaku.FullFlush },
];

function isYakuInLines(lines: readonly HandEndYakuLine[], yaku: Yaku): boolean {
  return lines.some((line) => line.yaku === yaku);
}

export function getYakuLinesAfterExclusions(
  lines: readonly HandEndYakuLine[],
  interpretationKind: AgariInterpretationKind,
): HandEndYakuLine[] {
  let filtered = [...lines];
  for (const rule of YAKU_EXCLUSION_RULES) {
    if (!isYakuInLines(filtered, rule.ifPresent)) {
      continue;
    }
    if (
      rule.remove === Yaku.SevenPairs &&
      interpretationKind !== AgariInterpretationKind.Standard
    ) {
      continue;
    }
    filtered = filtered.filter((line) => line.yaku !== rule.remove);
  }
  if (filtered.some((line) => isYakumanYaku(line.yaku))) {
    return filtered.filter((line) => isYakumanYaku(line.yaku));
  }
  return filtered;
}
