import type { TileCode } from './tiles.js';
import type { SeatIndex } from './seat.js';

export type MeldKind = 'chi' | 'pon' | 'ankan' | 'daiminkan' | 'kakan';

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
    case 'chi':
      return 3;
    case 'pon':
      return 3;
    case 'ankan':
    case 'daiminkan':
      return 4;
    case 'kakan':
      return 4;
  }
}
