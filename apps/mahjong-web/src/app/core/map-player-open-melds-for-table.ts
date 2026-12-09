import { MeldKind, getTileDisplayLabel, type Meld, type Player } from '@paifu/game-protocol';
import { TableOpenMeldTileOrientation, type TableOpenMeld } from '@paifu/playcanvas-table';

function getCalledTileIndexInOpenMeld(meld: Meld): number {
  if (meld.kind === MeldKind.Pon || meld.kind === MeldKind.Chi) {
    return 1;
  }
  return 0;
}

function mapWireMeldToTableOpenMeld(meld: Meld): TableOpenMeld | null {
  if (meld.kind !== MeldKind.Chi && meld.kind !== MeldKind.Pon) {
    return null;
  }
  if (meld.tiles.length !== 3) {
    return null;
  }
  const calledTileIndex = getCalledTileIndexInOpenMeld(meld);
  return {
    kind: meld.kind,
    tiles: meld.tiles.map((tileId, tileIndex) => ({
      tileId,
      displayLabel: getTileDisplayLabel(tileId),
      orientation:
        tileIndex === calledTileIndex
          ? TableOpenMeldTileOrientation.CalledSideways
          : TableOpenMeldTileOrientation.Standing,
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
