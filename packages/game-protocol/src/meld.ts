import { MeldKind } from './meld-kind.js';
import type { TileId } from '@paifu/tiles';

/** Open meld (tile taken from another seat's discard). */
export type OpenMeld = {
  readonly kind: MeldKind.Chi | MeldKind.Pon | MeldKind.Daiminkan | MeldKind.Kakan;
  readonly tiles: readonly TileId[];
  /** Index within {@link tiles} of the tile actually taken from the discard. */
  readonly calledTileIndex: number;
  /** Whether the called tile was a tsumogiri discard (drawn and discarded without entering the hand). */
  readonly isCalledTileTsumogiri: boolean;
  readonly fromSeat: number;
};

/** Closed kan — no called discard. */
export type AnkanMeld = {
  readonly kind: MeldKind.Ankan;
  readonly tiles: readonly TileId[];
};

export type Meld = OpenMeld | AnkanMeld;
