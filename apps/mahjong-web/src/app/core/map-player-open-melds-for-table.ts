import { MeldKind, getTileDisplayLabel, type Meld, type Player } from '@paifu/game-protocol';
import { TableOpenMeldTileOrientation, type TableOpenMeld } from '@paifu/playcanvas-table';

function mapWireMeldToTableOpenMeld(meld: Meld): TableOpenMeld | null {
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
      orientation:
        tileIndex === calledTileIndex
          ? TableOpenMeldTileOrientation.CalledInPlane
          : TableOpenMeldTileOrientation.FaceUp,
      isTsumogiri: tileIndex === calledTileIndex && meld.isCalledTileTsumogiri,
    })),
  };
}

export function mapPlayerOpenMeldsForTable(player: Player): readonly TableOpenMeld[] {
  const melds: TableOpenMeld[] = [];
  for (const wireMeld of player.melds) {
    const tableMeld = mapWireMeldToTableOpenMeld(wireMeld);
    if (tableMeld !== null) {
      melds.push(tableMeld);
    }
  }
  return melds;
}
