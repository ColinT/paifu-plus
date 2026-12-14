import {
  ConcealedTileVisibility,
  MeldedTileOrigin,
  MeldKind,
  type ConcealedTileWire,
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
    const tileId = meldedTile.tileId;
    return {
      tileId,
      orientation: getTableOpenMeldTileOrientation(true, tilePlacementMode),
      isTsumogiri: meldedTile.isTsumogiri,
      isFaceDown: false,
      isStackedOnCalledTile: false,
    };
  }
  if (meldedTile.concealedTile.kind === ConcealedTileVisibility.Hidden) {
    return null;
  }
  const tileId = meldedTile.concealedTile.tileId;
  return {
    tileId,
    orientation: getTableOpenMeldTileOrientation(false, tilePlacementMode),
    isTsumogiri: false,
    isFaceDown: false,
    isStackedOnCalledTile: false,
  };
}

/**
 * Ankan's two outer tiles are conventionally shown face-down, rotated sideways, regardless of the
 * ruleset's open-call tile-placement mode — there is no called tile to key off of (ankan is
 * self-declared from the concealed hand), this is a fixed concealed-kan convention. The caller
 * has already narrowed to `FromHand` and `Shown` (ankan is always 4×from-hand; a wire-hidden tile
 * drops the whole meld instead of calling this), per `narrow-parameter-types.mdc`.
 */
function getTableOpenMeldTileForAnkanTile(
  meldedTile: {
    readonly origin: MeldedTileOrigin.FromHand;
    readonly concealedTile: Extract<ConcealedTileWire, { kind: ConcealedTileVisibility.Shown }>;
  },
  tileIndex: number,
): TableOpenMeldTile {
  const isOuterTile = tileIndex === 0 || tileIndex === 3;
  return {
    tileId: meldedTile.concealedTile.tileId,
    orientation: isOuterTile
      ? TableOpenMeldTileOrientation.CalledInPlane
      : TableOpenMeldTileOrientation.FaceUp,
    isTsumogiri: false,
    isFaceDown: isOuterTile,
    isStackedOnCalledTile: false,
  };
}

function mapChiPonOrDaiminkanMeldToTableOpenMeld(
  meld: Meld,
  expectedTileCount: number,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeld | null {
  if (meld.tiles.length !== expectedTileCount) {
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

function mapAnkanMeldToTableOpenMeld(meld: Meld): TableOpenMeld | null {
  if (meld.tiles.length !== 4) {
    return null;
  }
  const tiles: TableOpenMeldTile[] = [];
  for (let tileIndex = 0; tileIndex < meld.tiles.length; tileIndex += 1) {
    const meldedTile = meld.tiles[tileIndex]!;
    if (meldedTile.origin !== MeldedTileOrigin.FromHand) {
      return null;
    }
    if (meldedTile.concealedTile.kind === ConcealedTileVisibility.Hidden) {
      return null;
    }
    tiles.push(
      getTableOpenMeldTileForAnkanTile(
        { origin: meldedTile.origin, concealedTile: meldedTile.concealedTile },
        tileIndex,
      ),
    );
  }
  return { kind: meld.kind, tiles };
}

/**
 * Kakan's first 3 tiles are the frozen original pon (2×from-hand + 1×from-discard, in whatever
 * order the ruleset placed them); the 4th is the later-added tile, rendered stacked above the
 * called tile from that embedded pon instead of taking its own row slot.
 */
function mapKakanMeldToTableOpenMeld(
  meld: Meld,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeld | null {
  if (meld.tiles.length !== 4) {
    return null;
  }
  const calledIndex = meld.tiles
    .slice(0, 3)
    .findIndex((meldedTile) => meldedTile.origin === MeldedTileOrigin.FromDiscard);
  if (calledIndex < 0) {
    return null;
  }
  const ponTiles: TableOpenMeldTile[] = [];
  for (let tileIndex = 0; tileIndex < 3; tileIndex += 1) {
    const tableTile = getTableOpenMeldTileForMeldedTile(meld.tiles[tileIndex]!, tilePlacementMode);
    if (tableTile === null) {
      return null;
    }
    ponTiles.push(tableTile);
  }
  const addedMeldedTile = meld.tiles[3]!;
  if (addedMeldedTile.origin !== MeldedTileOrigin.Added) {
    return null;
  }
  if (addedMeldedTile.concealedTile.kind === ConcealedTileVisibility.Hidden) {
    return null;
  }
  const calledTile = ponTiles[calledIndex]!;
  const addedTile: TableOpenMeldTile = {
    tileId: addedMeldedTile.concealedTile.tileId,
    orientation: calledTile.orientation,
    isTsumogiri: false,
    isFaceDown: false,
    isStackedOnCalledTile: true,
  };
  return { kind: meld.kind, tiles: [...ponTiles, addedTile] };
}

function mapWireMeldToTableOpenMeld(
  meld: Meld,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeld | null {
  switch (meld.kind) {
    case MeldKind.Chi:
    case MeldKind.Pon:
      return mapChiPonOrDaiminkanMeldToTableOpenMeld(meld, 3, tilePlacementMode);
    case MeldKind.Daiminkan:
      return mapChiPonOrDaiminkanMeldToTableOpenMeld(meld, 4, tilePlacementMode);
    case MeldKind.Ankan:
      return mapAnkanMeldToTableOpenMeld(meld);
    case MeldKind.Kakan:
      return mapKakanMeldToTableOpenMeld(meld, tilePlacementMode);
    default: {
      const _exhaustive: never = meld.kind;
      throw new Error(`unknown meld kind ${String(_exhaustive)}`);
    }
  }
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
