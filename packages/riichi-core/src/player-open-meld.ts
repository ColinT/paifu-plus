import { MeldKind, type Meld } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import { originalSeatOrdinal, type OriginalSeat } from './seats/original-seat.js';

export type PlayerOpenMeld = {
  readonly kind: MeldKind.Chi | MeldKind.Pon;
  readonly tiles: readonly [TileId, TileId, TileId];
  /** Index within {@link tiles} of the tile actually taken from the discard. */
  readonly calledTileIndex: number;
  readonly fromOriginalSeat: OriginalSeat;
};

export function playerOpenMeldToSnapshotMeld(meld: PlayerOpenMeld): Meld {
  return {
    kind: meld.kind,
    tiles: [...meld.tiles],
    calledTileIndex: meld.calledTileIndex,
    fromSeat: originalSeatOrdinal(meld.fromOriginalSeat),
  };
}
