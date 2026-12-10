import { MeldKind } from './meld-kind.js';
import type { MeldedTile } from './melded-tile.js';

/**
 * A chi, pon, daiminkan, kakan, or ankan. Every kind is this one shape — they differ only in
 * which {@link MeldedTile.origin} tags appear: chi/pon are 2×from-hand + 1×from-discard,
 * daiminkan is 3×from-hand + 1×from-discard, kakan is 2×from-hand + 1×from-discard (the frozen
 * original pon call) + 1×added, and ankan is 4×from-hand with no from-discard tile at all.
 */
export type Meld = {
  readonly kind: MeldKind;
  readonly tiles: readonly MeldedTile[];
};
