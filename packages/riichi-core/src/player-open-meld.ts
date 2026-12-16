import { MeldKind, MeldedTileOrigin } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import type { OriginalSeat } from './seats/original-seat.js';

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
