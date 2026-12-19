import type { HandEndYakuLine } from '@paifu/game-protocol';

export function getTotalHanFromYakuLines(yakuLines: readonly HandEndYakuLine[]): number {
  let total = 0;
  for (const line of yakuLines) {
    total += line.han;
  }
  return total;
}
