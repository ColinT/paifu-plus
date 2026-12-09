import { MeldKind, type Meld } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import { originalSeatOrdinal, type OriginalSeat } from './seats/original-seat.js';

export type PlayerOpenMeld = {
  readonly kind: MeldKind.Chi | MeldKind.Pon;
  readonly tiles: readonly [TileId, TileId, TileId];
  readonly fromOriginalSeat: OriginalSeat;
};

export function playerOpenMeldToSnapshotMeld(meld: PlayerOpenMeld): Meld {
  return {
    kind: meld.kind,
    tiles: [...meld.tiles],
    fromSeat: originalSeatOrdinal(meld.fromOriginalSeat),
  };
}
