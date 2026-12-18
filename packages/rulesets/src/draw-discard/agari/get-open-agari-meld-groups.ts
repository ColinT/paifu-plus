import { MeldKind } from '@paifu/game-protocol';
import type { PlayerOpenMeld } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';
import type { AgariMeldGroup } from './agari-meld-group.js';

export function getOpenAgariMeldGroups(
  melds: readonly PlayerOpenMeld[],
): readonly AgariMeldGroup[] {
  const groups: AgariMeldGroup[] = [];
  for (const meld of melds) {
    const tileIds = meld.tiles.map((meldTile) => meldTile.tileId);
    if (meld.kind === MeldKind.Chi) {
      groups.push({ kind: AgariMeldGroupKind.Sequence, tiles: tileIds });
      continue;
    }
    if (
      meld.kind === MeldKind.Pon ||
      meld.kind === MeldKind.Daiminkan ||
      meld.kind === MeldKind.Kakan ||
      meld.kind === MeldKind.Ankan
    ) {
      const tripletTileId = tileIds[0];
      if (tripletTileId === undefined) {
        continue;
      }
      groups.push({
        kind: AgariMeldGroupKind.Triplet,
        tiles: [tripletTileId, tripletTileId, tripletTileId],
      });
    }
  }
  return groups;
}
