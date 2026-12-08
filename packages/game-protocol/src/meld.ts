import { MeldKind } from './meld-kind.js';

/** Open meld (tile taken from another seat's discard). */
export type OpenMeld = {
  readonly kind: MeldKind.Chi | MeldKind.Pon | MeldKind.Daiminkan | MeldKind.Kakan;
  readonly tiles: readonly number[];
  readonly fromSeat: number;
};

/** Closed kan — no called discard. */
export type AnkanMeld = {
  readonly kind: MeldKind.Ankan;
  readonly tiles: readonly number[];
};

export type Meld = OpenMeld | AnkanMeld;
