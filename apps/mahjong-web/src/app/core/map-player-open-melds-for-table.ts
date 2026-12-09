import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  MeldKind,
  getTileDisplayLabel,
  type Meld,
  type Player,
} from '@paifu/game-protocol';
import {
  TableOpenMeldTileOrientation,
  getOpenMeldCalledTileIndex,
  type TableOpenMeld,
} from '@paifu/playcanvas-table';

function getDiscarderCompassSeatIndex(fromSeatOrdinal: number): number {
  if (fromSeatOrdinal < 0 || fromSeatOrdinal >= ORIGINAL_SEATS_COMPASS_ORDER.length) {
    return 0;
  }
  return fromSeatOrdinal;
}

function mapWireMeldToTableOpenMeld(
  meld: Meld,
  ownerCompassSeatIndex: number,
): TableOpenMeld | null {
  if (meld.kind !== MeldKind.Chi && meld.kind !== MeldKind.Pon) {
    return null;
  }
  if (meld.tiles.length !== 3) {
    return null;
  }
  const calledTileIndex = getOpenMeldCalledTileIndex(
    ownerCompassSeatIndex,
    getDiscarderCompassSeatIndex(meld.fromSeat),
  );
  return {
    kind: meld.kind,
    tiles: meld.tiles.map((tileId, tileIndex) => ({
      tileId,
      displayLabel: getTileDisplayLabel(tileId),
      orientation:
        tileIndex === calledTileIndex
          ? TableOpenMeldTileOrientation.CalledInPlane
          : TableOpenMeldTileOrientation.FaceUp,
    })),
  };
}

export function mapPlayerOpenMeldsForTable(
  player: Player,
  ownerCompassSeatIndex: number,
): readonly TableOpenMeld[] {
  const melds: TableOpenMeld[] = [];
  for (const wireMeld of player.melds) {
    const tableMeld = mapWireMeldToTableOpenMeld(wireMeld, ownerCompassSeatIndex);
    if (tableMeld !== null) {
      melds.push(tableMeld);
    }
  }
  return melds;
}
