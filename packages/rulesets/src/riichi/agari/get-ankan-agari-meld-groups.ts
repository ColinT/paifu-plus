import { MeldKind } from '@paifu/game-protocol';
import type { PlayerOpenMeld } from '@paifu/riichi-core';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';
import type { AgariMeldGroup } from './agari-meld-group.js';

export function getAnkanAgariMeldGroups(
  melds: readonly PlayerOpenMeld[],
): readonly AgariMeldGroup[] {
  const groups: AgariMeldGroup[] = [];
  for (const meld of melds) {
    if (meld.kind !== MeldKind.Ankan) {
      continue;
    }
    const tripletTileId = meld.tiles[0]?.tileId;
    if (tripletTileId === undefined) {
      continue;
    }
    groups.push({
      kind: AgariMeldGroupKind.Triplet,
      tileIds: [tripletTileId, tripletTileId, tripletTileId],
    });
  }
  return groups;
}
