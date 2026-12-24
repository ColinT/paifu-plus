import {
  ConcealedTileVisibility,
  MeldedTileOrigin,
  MeldKind,
  type Meld,
  type MeldedTile,
  type Player,
} from '@paifu/game-protocol';
import {
  TableOpenMeldTileFace,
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

type NonAddedMeldedTile = Exclude<MeldedTile, { origin: MeldedTileOrigin.Added }>;

/** The wire parser already rejects an added tile outside a kakan's 4th slot, so this is a broken-validation guard. */
function getNonAddedMeldedTileOrThrow(meldedTile: MeldedTile): NonAddedMeldedTile {
  if (meldedTile.origin === MeldedTileOrigin.Added) {
    throw new Error('meld tile must not be added here; the wire parser should have rejected this');
  }
  return meldedTile;
}

/**
 * A from-discard tile was already shown face-up to the table before being called, so it always
 * has a real identity. A from-hand tile renders face-down with no `tileId` when this viewer
 * doesn't know it (wire-hidden) — the tile is still physically on the table (e.g. an opponent's
 * concealed ankan, set aside face-down), just without a texture to put on it. A kakan's added
 * tile is always shown and is mapped separately.
 */
function getTableOpenMeldTileForMeldedTile(
  meldedTile: NonAddedMeldedTile,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeldTile {
  if (meldedTile.origin === MeldedTileOrigin.FromDiscard) {
    return {
      face: TableOpenMeldTileFace.Shown,
      tileId: meldedTile.tileId,
      orientation: getTableOpenMeldTileOrientation(true, tilePlacementMode),
      isTsumogiri: meldedTile.isTsumogiri,
      isAddedBesideCalledTile: false,
    };
  }
  const orientation = getTableOpenMeldTileOrientation(false, tilePlacementMode);
  if (meldedTile.concealedTile.kind === ConcealedTileVisibility.Hidden) {
    return {
      face: TableOpenMeldTileFace.Hidden,
      orientation,
      isAddedBesideCalledTile: false,
    };
  }
  return {
    face: TableOpenMeldTileFace.Shown,
    tileId: meldedTile.concealedTile.tileId,
    orientation,
    isTsumogiri: false,
    isAddedBesideCalledTile: false,
  };
}

/**
 * Ankan lays out as a normal open-meld row (no called-tile in-plane rotation). Concealed tiles —
 * catalog-sorted outers and any wire-hidden inners — render face-down with caramel side up on the
 * felt, same convention as wall tiles.
 */
function getTableOpenMeldTileForAnkanTile(
  meldedTile: Extract<MeldedTile, { origin: MeldedTileOrigin.FromHand }>,
  tileIndex: number,
): TableOpenMeldTile {
  const orientation = TableOpenMeldTileOrientation.FaceUp;
  const isOuterTile = tileIndex === 0 || tileIndex === 3;
  if (isOuterTile || meldedTile.concealedTile.kind === ConcealedTileVisibility.Hidden) {
    return {
      face: TableOpenMeldTileFace.Hidden,
      orientation,
      isAddedBesideCalledTile: false,
    };
  }
  return {
    face: TableOpenMeldTileFace.Shown,
    tileId: meldedTile.concealedTile.tileId,
    orientation,
    isTsumogiri: false,
    isAddedBesideCalledTile: false,
  };
}

/**
 * Chi/Pon/Daiminkan all map one-tile-at-a-time the same way. The wire parser has already
 * validated this kind's tile count and origin composition (see `parse-player.ts`'s
 * `validateMeldedTileOriginCounts`), so this never needs to re-check that shape itself.
 */
function mapChiPonOrDaiminkanMeldToTableOpenMeld(
  meld: Meld,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeld {
  const tiles = meld.tiles.map((meldedTile) =>
    getTableOpenMeldTileForMeldedTile(getNonAddedMeldedTileOrThrow(meldedTile), tilePlacementMode),
  );
  return { kind: meld.kind, tiles };
}

/**
 * The wire parser has already validated that an ankan meld has exactly 4 from-hand tiles (see
 * `parse-player.ts`'s `validateMeldedTileOriginCounts`), so a tile with any other origin here
 * means that validation is broken, not a valid state for this function to handle gracefully.
 */
function mapAnkanMeldToTableOpenMeld(meld: Meld): TableOpenMeld {
  const tiles: TableOpenMeldTile[] = [];
  for (let tileIndex = 0; tileIndex < meld.tiles.length; tileIndex += 1) {
    const meldedTile = meld.tiles[tileIndex]!;
    if (meldedTile.origin !== MeldedTileOrigin.FromHand) {
      throw new Error(
        'ankan meld tile must be from hand; the wire parser should have rejected this',
      );
    }
    tiles.push(getTableOpenMeldTileForAnkanTile(meldedTile, tileIndex));
  }
  return { kind: meld.kind, tiles };
}

/**
 * Kakan's first 3 tiles are the frozen original pon (2×from-hand + 1×from-discard, in whatever
 * order the ruleset placed them); the 4th is the later-added tile, laid flat beside the called
 * tile from that embedded pon (toward the table center) instead of taking its own row slot. The
 * wire parser has already validated this exact composition (see `parse-player.ts`'s
 * `validateMeldedTileOriginCounts`), so a mismatch here means that validation is broken, not a
 * valid state for this function to handle gracefully.
 */
function mapKakanMeldToTableOpenMeld(
  meld: Meld,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeld {
  const calledIndex = meld.tiles
    .slice(0, 3)
    .findIndex((meldedTile) => meldedTile.origin === MeldedTileOrigin.FromDiscard);
  if (calledIndex < 0) {
    throw new Error(
      'kakan meld must have exactly one from-discard tile among its first 3; the wire parser should have rejected this',
    );
  }
  const ponTiles = meld.tiles
    .slice(0, 3)
    .map((meldedTile) =>
      getTableOpenMeldTileForMeldedTile(
        getNonAddedMeldedTileOrThrow(meldedTile),
        tilePlacementMode,
      ),
    );
  const addedMeldedTile = meld.tiles[3]!;
  if (addedMeldedTile.origin !== MeldedTileOrigin.Added) {
    throw new Error(
      "kakan meld's 4th tile must be added; the wire parser should have rejected this",
    );
  }
  const calledTile = ponTiles[calledIndex]!;
  const addedTile: TableOpenMeldTile = {
    face: TableOpenMeldTileFace.Shown,
    tileId: addedMeldedTile.tileId,
    orientation: calledTile.orientation,
    isTsumogiri: false,
    isAddedBesideCalledTile: true,
  };
  return { kind: meld.kind, tiles: [...ponTiles, addedTile] };
}

function mapWireMeldToTableOpenMeld(
  meld: Meld,
  tilePlacementMode: OpenCallTilePlacementMode,
): TableOpenMeld {
  switch (meld.kind) {
    case MeldKind.Chi:
    case MeldKind.Pon:
    case MeldKind.Daiminkan:
      return mapChiPonOrDaiminkanMeldToTableOpenMeld(meld, tilePlacementMode);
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

export function mapWireMeldsToTableOpenMelds(
  melds: readonly Meld[],
  tilePlacementMode: OpenCallTilePlacementMode,
): readonly TableOpenMeld[] {
  return melds.map((wireMeld) => mapWireMeldToTableOpenMeld(wireMeld, tilePlacementMode));
}

export function mapPlayerOpenMeldsForTable(
  player: Player,
  tilePlacementMode: OpenCallTilePlacementMode,
): readonly TableOpenMeld[] {
  return mapWireMeldsToTableOpenMelds(player.melds, tilePlacementMode);
}
