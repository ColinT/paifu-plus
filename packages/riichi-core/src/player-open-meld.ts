import { MeldKind, type Meld } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import { originalSeatOrdinal, type OriginalSeat } from './seats/original-seat.js';

export type PlayerOpenMeld = {
  readonly kind: MeldKind.Chi | MeldKind.Pon;
  readonly tiles: readonly [TileId, TileId, TileId];
  /** Index within {@link tiles} of the tile actually taken from the discard. */
  readonly calledTileIndex: number;
  /** Whether the called tile was a tsumogiri discard (drawn and discarded without entering the hand). */
  readonly isCalledTileTsumogiri: boolean;
  readonly fromOriginalSeat: OriginalSeat;
};

export function getSnapshotMeldForPlayerOpenMeld(meld: PlayerOpenMeld): Meld {
  return {
    kind: meld.kind,
    tiles: [...meld.tiles],
    calledTileIndex: meld.calledTileIndex,
    isCalledTileTsumogiri: meld.isCalledTileTsumogiri,
    fromSeat: originalSeatOrdinal(meld.fromOriginalSeat),
  };
}
