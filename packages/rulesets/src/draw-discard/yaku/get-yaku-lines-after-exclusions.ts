import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';

type YakuExclusionRule = {
  readonly ifPresent: Yaku;
  readonly remove: Yaku;
};

const YAKU_EXCLUSION_RULES: readonly YakuExclusionRule[] = [
  { ifPresent: Yaku.Ryanpeikou, remove: Yaku.SevenPairs },
  { ifPresent: Yaku.Ryanpeikou, remove: Yaku.Iipeikou },
  { ifPresent: Yaku.Junchan, remove: Yaku.Chanta },
  { ifPresent: Yaku.FullFlush, remove: Yaku.HalfFlush },
];

function hasYaku(lines: readonly HandEndYakuLine[], yaku: Yaku): boolean {
  return lines.some((line) => line.yaku === yaku);
}

export function getYakuLinesAfterExclusions(lines: readonly HandEndYakuLine[]): HandEndYakuLine[] {
  let filtered = [...lines];
  for (const rule of YAKU_EXCLUSION_RULES) {
    if (!hasYaku(filtered, rule.ifPresent)) {
      continue;
    }
    filtered = filtered.filter((line) => line.yaku !== rule.remove);
  }
  return filtered;
}
