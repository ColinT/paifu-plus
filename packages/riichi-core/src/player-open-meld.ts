import {
  ConcealedTileVisibility,
  MeldKind,
  MeldedTileOrigin,
  type Meld,
  type MeldedTile,
} from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import { originalSeatOrdinal, type OriginalSeat } from './seats/original-seat.js';

/**
 * Domain-level counterpart of {@link MeldedTile}: the server always knows every tile, so
 * from-hand/added tiles are a plain {@link TileId}, not a per-viewer {@link ConcealedTileWire}.
 * Concealment is applied only when converting to the wire {@link Meld} for a given viewer.
 */
export type PlayerMeldedTile =
  | { readonly origin: MeldedTileOrigin.FromHand; readonly tileId: TileId }
  | {
      readonly origin: MeldedTileOrigin.FromDiscard;
      readonly tileId: TileId;
      readonly isTsumogiri: boolean;
      readonly fromOriginalSeat: OriginalSeat;
    }
  | { readonly origin: MeldedTileOrigin.Added; readonly tileId: TileId };

export type PlayerOpenMeld = {
  readonly kind: MeldKind;
  readonly tiles: readonly PlayerMeldedTile[];
};

/**
 * Every meld kind is shown fully to every viewer today, including ankan's concealed-from-others
 * tiles — this engine has no per-viewer snapshot concealment yet, so the hidden path on
 * {@link MeldedTile.FromHand} is unreachable but typed for when it is.
 */
function getSnapshotMeldedTile(tile: PlayerMeldedTile): MeldedTile {
  if (tile.origin === MeldedTileOrigin.FromDiscard) {
    return {
      origin: tile.origin,
      tileId: tile.tileId,
      isTsumogiri: tile.isTsumogiri,
      fromSeat: originalSeatOrdinal(tile.fromOriginalSeat),
    };
  }
  return {
    origin: tile.origin,
    concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: tile.tileId },
  };
}

export function getSnapshotMeldForPlayerOpenMeld(meld: PlayerOpenMeld): Meld {
  return {
    kind: meld.kind,
    tiles: meld.tiles.map(getSnapshotMeldedTile),
  };
}
