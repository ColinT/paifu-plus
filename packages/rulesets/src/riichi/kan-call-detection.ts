import { MeldKind } from '@paifu/game-protocol';
import type { PlayerOpenMeld } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { getTileEquivalentOptions } from './tile-equivalence.js';

/**
 * Every group of exactly 4 concealed tiles sharing the same value — the only way to form an
 * ankan. Unlike pon (where a hand can hold more matching tiles than it needs, offering a choice
 * of which pair to use), a tileset only ever has 4 copies of one value, so finding all 4 in
 * concealed leaves no combinatorial choice: there is exactly one ankan per matching value.
 */
export function getAnkanTileGroupsFromConcealed(
  concealed: readonly TileId[],
): readonly (readonly [TileId, TileId, TileId, TileId])[] {
  const groupedByEquivalence = new Map<string, TileId[]>();
  for (const tile of concealed) {
    const groupKey = getTileEquivalentOptions(tile).join('\0');
    const groupTiles = groupedByEquivalence.get(groupKey) ?? [];
    groupTiles.push(tile);
    groupedByEquivalence.set(groupKey, groupTiles);
  }
  const ankanGroups: (readonly [TileId, TileId, TileId, TileId])[] = [];
  for (const groupTiles of groupedByEquivalence.values()) {
    if (groupTiles.length === 4) {
      ankanGroups.push([groupTiles[0]!, groupTiles[1]!, groupTiles[2]!, groupTiles[3]!]);
    }
  }
  return ankanGroups;
}

/**
 * The single combination of 3 concealed tiles that would complete a daiminkan on `calledTile`,
 * or none if the hand doesn't hold all 3 remaining copies. As with ankan, a tileset only ever has
 * 4 copies of one value — 3 concealed plus the called discard — so there is no partial-kan
 * choice: either the hand holds exactly the 3 remaining copies, or it can't daiminkan at all.
 */
export function getDaiminkanTileCombinationsFromConcealed(
  concealed: readonly TileId[],
  calledTile: TileId,
): readonly (readonly [TileId, TileId, TileId])[] {
  const equivalentOptions = getTileEquivalentOptions(calledTile);
  const matchingConcealedTiles = concealed.filter((tile) => equivalentOptions.includes(tile));
  if (matchingConcealedTiles.length !== 3) {
    return [];
  }
  return [[matchingConcealedTiles[0]!, matchingConcealedTiles[1]!, matchingConcealedTiles[2]!]];
}

/**
 * Concealed tile ids that would upgrade an existing pon meld to a kakan — one per pon meld that
 * has a matching 4th copy still in hand. A hand can hold at most one such match per pon (the
 * tileset only ever has 4 copies of a value, and 3 are already in the pon), so each matching pon
 * contributes at most one kakan option.
 */
export function getKakanTileIdsForExistingPonMelds(
  concealed: readonly TileId[],
  melds: readonly PlayerOpenMeld[],
): readonly TileId[] {
  const kakanTileIds: TileId[] = [];
  for (const meld of melds) {
    if (meld.kind !== MeldKind.Pon) {
      continue;
    }
    const representativeTileId = meld.tiles[0]?.tileId;
    if (representativeTileId === undefined) {
      continue;
    }
    const equivalentOptions = getTileEquivalentOptions(representativeTileId);
    const matchingConcealedTile = concealed.find((tile) => equivalentOptions.includes(tile));
    if (matchingConcealedTile !== undefined) {
      kakanTileIds.push(matchingConcealedTile);
    }
  }
  return kakanTileIds;
}

/**
 * The existing pon meld a kakan on `tileId` upgrades — the one pon whose representative tile
 * shares `tileId`'s catalog value (e.g. a plain 5 kakan still matches a pon holding the red 5).
 * `undefined` only when `tileId` doesn't match any pon meld, which legal-action generation
 * should have already ruled out.
 */
export function getPonMeldForKakanTile(
  melds: readonly PlayerOpenMeld[],
  tileId: TileId,
): PlayerOpenMeld | undefined {
  return melds.find(
    (meld) =>
      meld.kind === MeldKind.Pon &&
      meld.tiles[0] !== undefined &&
      getTileEquivalentOptions(meld.tiles[0].tileId).includes(tileId),
  );
}
