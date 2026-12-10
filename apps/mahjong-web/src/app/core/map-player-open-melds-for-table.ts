import { MeldKind, getTileDisplayLabel, type Meld, type Player } from '@paifu/game-protocol';
import { TableOpenMeldTileOrientation, type TableOpenMeld } from '@paifu/playcanvas-table';
import { OpenCallTilePlacementMode } from '@paifu/rulesets';

function getTableOpenMeldTileOrientation(
  tileIndex: number,
  calledTileIndex: number,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeldTileOrientation {
  if (
    tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated &&
    tileIndex === calledTileIndex
  ) {
    return TableOpenMeldTileOrientation.CalledInPlane;
  }
  return TableOpenMeldTileOrientation.FaceUp;
}

function mapWireMeldToTableOpenMeld(
  meld: Meld,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeld | null {
  if (meld.kind !== MeldKind.Chi && meld.kind !== MeldKind.Pon) {
    return null;
  }
  if (meld.tiles.length !== 3) {
    return null;
  }
  const calledTileIndex = meld.calledTileIndex;
  return {
    kind: meld.kind,
    tiles: meld.tiles.map((tileId, tileIndex) => ({
      tileId,
      displayLabel: getTileDisplayLabel(tileId),
      orientation: getTableOpenMeldTileOrientation(tileIndex, calledTileIndex, tilePlacementMode),
      isTsumogiri: tileIndex === calledTileIndex && meld.isCalledTileTsumogiri,
    })),
  };
}

export function mapPlayerOpenMeldsForTable(
  player: Player,
  tilePlacementMode: OpenCallTilePlacementMode,
): readonly TableOpenMeld[] {
  const melds: TableOpenMeld[] = [];
  for (const wireMeld of player.melds) {
    const tableMeld = mapWireMeldToTableOpenMeld(wireMeld, tilePlacementMode);
    if (tableMeld !== null) {
      melds.push(tableMeld);
    }
  }
  return melds;
}
