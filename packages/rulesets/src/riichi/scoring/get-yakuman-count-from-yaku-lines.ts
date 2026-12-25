import type { HandEndYakuLine } from '@paifu/game-protocol';
import { isYakumanYaku } from '../yaku/yakuman-yaku.js';

export function getYakumanCountFromYakuLines(yakuLines: readonly HandEndYakuLine[]): number {
  let yakumanCount = 0;
  for (const line of yakuLines) {
    if (isYakumanYaku(line.yaku)) {
      yakumanCount += 1;
    }
  }
  return yakumanCount;
}
