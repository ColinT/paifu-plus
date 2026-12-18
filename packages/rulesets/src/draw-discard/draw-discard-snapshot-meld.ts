import {
  ConcealedTileVisibility,
  MeldKind,
  MeldedTileOrigin,
  type Meld,
  type MeldedTile,
} from '@paifu/game-protocol';
import type { PlayerOpenMeld, PlayerMeldedTile } from '@paifu/riichi-core';
import { originalSeatOrdinal, type OriginalSeat, type TileCatalog } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';

function getShownConcealedTile(tileId: TileId): {
  readonly kind: ConcealedTileVisibility.Shown;
  readonly tileId: TileId;
} {
  return { kind: ConcealedTileVisibility.Shown, tileId };
}

function getSnapshotMeldedTileAlwaysShown(tile: PlayerMeldedTile): MeldedTile {
  if (tile.origin === MeldedTileOrigin.FromDiscard) {
    return {
      origin: tile.origin,
      tileId: tile.tileId,
      isTsumogiri: tile.isTsumogiri,
      fromSeat: originalSeatOrdinal(tile.fromOriginalSeat),
    };
  }
  if (tile.origin === MeldedTileOrigin.Added) {
    return { origin: tile.origin, tileId: tile.tileId };
  }
  return {
    origin: tile.origin,
    concealedTile: getShownConcealedTile(tile.tileId),
  };
}

function getDrawDiscardSnapshotAnkanForViewer(
  catalog: TileCatalog,
  meld: PlayerOpenMeld,
  meldOwnerOriginalSeat: OriginalSeat,
  viewerOriginalSeat: OriginalSeat | null,
): Meld {
  const isMeldOwner = viewerOriginalSeat === meldOwnerOriginalSeat;
  const fromHandTiles = meld.tiles.filter(
    (tile): tile is Extract<PlayerMeldedTile, { origin: MeldedTileOrigin.FromHand }> =>
      tile.origin === MeldedTileOrigin.FromHand,
  );
  const sortedFromHandTiles = fromHandTiles
    .slice()
    .sort((left, right) => catalog.compare(left.tileId, right.tileId));
  const wireTiles: MeldedTile[] = sortedFromHandTiles.map((tile, index) => {
    const isHiddenFromViewer =
      !isMeldOwner && (index === 0 || index === sortedFromHandTiles.length - 1);
    return {
      origin: MeldedTileOrigin.FromHand,
      concealedTile: isHiddenFromViewer
        ? { kind: ConcealedTileVisibility.Hidden }
        : getShownConcealedTile(tile.tileId),
    };
  });
  return { kind: MeldKind.Ankan, tiles: wireTiles };
}

/**
 * Standard riichi visibility for open melds on {@link match_snapshot}: open calls are fully
 * public; ankan hides the two outer tiles (by catalog sort) from non-owners — same convention as
 * {@link getDrawDiscardGameActionMeldTiles}.
 */
export function getDrawDiscardSnapshotMeldForViewer(
  catalog: TileCatalog,
  meld: PlayerOpenMeld,
  meldOwnerOriginalSeat: OriginalSeat,
  viewerOriginalSeat: OriginalSeat | null,
): Meld {
  if (meld.kind === MeldKind.Ankan) {
    return getDrawDiscardSnapshotAnkanForViewer(
      catalog,
      meld,
      meldOwnerOriginalSeat,
      viewerOriginalSeat,
    );
  }
  return {
    kind: meld.kind,
    tiles: meld.tiles.map(getSnapshotMeldedTileAlwaysShown),
  };
}
