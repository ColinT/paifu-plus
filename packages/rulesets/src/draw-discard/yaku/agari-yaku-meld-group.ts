import { MeldKind } from '@paifu/game-protocol';
import type { PlayerOpenMeld, TileId } from '@paifu/riichi-core';

export enum AgariYakuMeldGroupKind {
  Sequence = 'sequence',
  Triplet = 'triplet',
  Pair = 'pair',
}

export type AgariYakuMeldGroup = {
  readonly kind: AgariYakuMeldGroupKind;
  readonly tiles: readonly TileId[];
};

export function getAgariYakuMeldGroupsFromOpenMelds(
  melds: readonly PlayerOpenMeld[],
): readonly AgariYakuMeldGroup[] {
  const groups: AgariYakuMeldGroup[] = [];
  for (const meld of melds) {
    const tileIds = meld.tiles.map((meldTile) => meldTile.tileId);
    if (meld.kind === MeldKind.Chi) {
      groups.push({ kind: AgariYakuMeldGroupKind.Sequence, tiles: tileIds });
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
        kind: AgariYakuMeldGroupKind.Triplet,
        tiles: [tripletTileId, tripletTileId, tripletTileId],
      });
    }
  }
  return groups;
}
