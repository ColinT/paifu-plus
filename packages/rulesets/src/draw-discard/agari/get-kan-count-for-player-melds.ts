import { MeldKind } from '@paifu/game-protocol';
import type { PlayerOpenMeld } from '@paifu/riichi-core';

export function getKanCountForPlayerMelds(melds: readonly PlayerOpenMeld[]): number {
  let kanCount = 0;
  for (const meld of melds) {
    if (
      meld.kind === MeldKind.Ankan ||
      meld.kind === MeldKind.Daiminkan ||
      meld.kind === MeldKind.Kakan
    ) {
      kanCount += 1;
    }
  }
  return kanCount;
}
