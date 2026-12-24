import type { GameActionMeldTile } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  TableOpenMeldTileFace,
  TableOpenMeldTileOrientation,
  type TableOpenMeld,
} from '@paifu/playcanvas-table';

export enum MeldPreviewSlotKind {
  Single = 'single',
  CalledWithAdded = 'calledWithAdded',
}

export type MeldPreviewSlot =
  | { readonly kind: MeldPreviewSlotKind.Single; readonly tile: GameActionMeldTile }
  | {
      readonly kind: MeldPreviewSlotKind.CalledWithAdded;
      readonly calledTile: GameActionMeldTile;
      readonly addedTile: GameActionMeldTile;
    };

export function getMeldPreviewSlotsForGameActionMeldTiles(
  tiles: readonly GameActionMeldTile[],
): readonly MeldPreviewSlot[] {
  const addedTile = tiles.find((tile) => tile.isAddedTile);
  const slots: MeldPreviewSlot[] = [];
  for (const tile of tiles) {
    if (tile.isAddedTile) {
      continue;
    }
    if (addedTile !== undefined && tile.isCalledTile) {
      slots.push({ kind: MeldPreviewSlotKind.CalledWithAdded, calledTile: tile, addedTile });
    } else {
      slots.push({ kind: MeldPreviewSlotKind.Single, tile });
    }
  }
  return slots;
}

function tableOpenMeldTileToGameActionMeldTile(
  tile: TableOpenMeld['tiles'][number],
): GameActionMeldTile | null {
  if (tile.face === TableOpenMeldTileFace.Hidden) {
    return {
      tileId: TileId.Man1,
      isCalledTile: false,
      isAddedTile: false,
      isConcealedFromOtherPlayers: true,
    };
  }
  return {
    tileId: tile.tileId,
    isCalledTile: tile.orientation === TableOpenMeldTileOrientation.CalledInPlane,
    isAddedTile: tile.isAddedBesideCalledTile,
    isConcealedFromOtherPlayers: false,
  };
}

export function getMeldPreviewSlotsForTableOpenMeld(
  meld: TableOpenMeld,
): readonly MeldPreviewSlot[] {
  const addedTileEntry = meld.tiles.find(
    (tile) => tile.face === TableOpenMeldTileFace.Shown && tile.isAddedBesideCalledTile,
  );
  const addedTile =
    addedTileEntry === undefined
      ? undefined
      : tableOpenMeldTileToGameActionMeldTile(addedTileEntry);

  const slots: MeldPreviewSlot[] = [];
  for (const tableTile of meld.tiles) {
    if (tableTile.isAddedBesideCalledTile) {
      continue;
    }
    const previewTile = tableOpenMeldTileToGameActionMeldTile(tableTile);
    if (previewTile === null) {
      continue;
    }
    if (
      addedTile !== undefined &&
      previewTile.isCalledTile &&
      tableTile.face === TableOpenMeldTileFace.Shown &&
      tableTile.orientation === TableOpenMeldTileOrientation.CalledInPlane
    ) {
      slots.push({
        kind: MeldPreviewSlotKind.CalledWithAdded,
        calledTile: previewTile,
        addedTile,
      });
      continue;
    }
    slots.push({ kind: MeldPreviewSlotKind.Single, tile: previewTile });
  }
  return slots;
}
