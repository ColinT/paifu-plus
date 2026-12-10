import {
  ConcealedTileVisibility,
  MeldedTileOrigin,
  MeldKind,
  getTileDisplayLabel,
  type Meld,
  type MeldedTile,
  type Player,
} from '@paifu/game-protocol';
import {
  TableOpenMeldTileOrientation,
  type TableOpenMeld,
  type TableOpenMeldTile,
} from '@paifu/playcanvas-table';
import { OpenCallTilePlacementMode } from '@paifu/rulesets';

function getTableOpenMeldTileOrientation(
  isFromDiscard: boolean,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeldTileOrientation {
  if (tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated && isFromDiscard) {
    return TableOpenMeldTileOrientation.CalledInPlane;
  }
  return TableOpenMeldTileOrientation.FaceUp;
}

/** `null` when a from-hand/added tile is hidden to this viewer — not representable on the table. */
function getTableOpenMeldTileForMeldedTile(
  meldedTile: MeldedTile,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeldTile | null {
  if (meldedTile.origin === MeldedTileOrigin.FromDiscard) {
    const tileId = meldedTile.tile;
    return {
      tileId,
      displayLabel: getTileDisplayLabel(tileId),
      orientation: getTableOpenMeldTileOrientation(true, tilePlacementMode),
      isTsumogiri: meldedTile.isTsumogiri,
    };
  }
  if (meldedTile.tile.kind === ConcealedTileVisibility.Hidden) {
    return null;
  }
  const tileId = meldedTile.tile.tile;
  return {
    tileId,
    displayLabel: getTileDisplayLabel(tileId),
    orientation: getTableOpenMeldTileOrientation(false, tilePlacementMode),
    isTsumogiri: false,
  };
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
  const tiles: TableOpenMeldTile[] = [];
  for (const meldedTile of meld.tiles) {
    const tableTile = getTableOpenMeldTileForMeldedTile(meldedTile, tilePlacementMode);
    if (tableTile === null) {
      return null;
    }
    tiles.push(tableTile);
  }
  return { kind: meld.kind, tiles };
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
