import { MeldKind } from '@paifu/game-protocol';
import type { TileCode } from './tiles.js';
import type { SeatIndex } from './seat.js';

export { MeldKind } from '@paifu/game-protocol';

export interface Meld {
  readonly kind: MeldKind;
  /** All tiles in the meld (sorted). */
  readonly tiles: readonly TileCode[];
  /** Tile taken from discard (minus melds). */
  readonly calledTile?: TileCode;
  readonly fromSeat?: SeatIndex;
}

export function meldTileCount(kind: MeldKind): number {
  switch (kind) {
    case MeldKind.Chi:
      return 3;
    case MeldKind.Pon:
      return 3;
    case MeldKind.Ankan:
    case MeldKind.Daiminkan:
      return 4;
    case MeldKind.Kakan:
      return 4;
  }
}
