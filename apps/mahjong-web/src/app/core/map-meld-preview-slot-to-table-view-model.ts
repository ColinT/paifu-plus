import type { GameActionMeldTile } from '@paifu/game-protocol';
import {
  TableMeldPreviewSlotKind,
  type TableMeldPreviewSlotViewModel,
  type TableMeldPreviewTileViewModel,
} from '@paifu/playcanvas-table';
import { MeldPreviewSlotKind, type MeldPreviewSlot } from './meld-preview-slot.js';

function mapMeldPreviewTile(tile: GameActionMeldTile): TableMeldPreviewTileViewModel {
  return {
    tileId: tile.isConcealedFromOtherPlayers ? null : tile.tileId,
    isCalledTile: tile.isCalledTile,
  };
}

export function mapMeldPreviewSlotsToTableViewModel(
  slots: readonly MeldPreviewSlot[],
): readonly TableMeldPreviewSlotViewModel[] {
  return slots.map((slot): TableMeldPreviewSlotViewModel => {
    if (slot.kind === MeldPreviewSlotKind.Single) {
      return {
        kind: TableMeldPreviewSlotKind.Single,
        tile: mapMeldPreviewTile(slot.tile),
      };
    }
    return {
      kind: TableMeldPreviewSlotKind.CalledWithAdded,
      calledTile: mapMeldPreviewTile(slot.calledTile),
      addedTile: mapMeldPreviewTile(slot.addedTile),
    };
  });
}
