import { MeldKind } from './meld-kind.js';
import { MeldedTileOrigin, type MeldedTile } from './melded-tile.js';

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

/** How many tiles a {@link Meld} of this kind always has — chi/pon/daiminkan/kakan/ankan each have exactly one fixed size. */
export function getExpectedMeldTileCount(kind: MeldKind): number {
  switch (kind) {
    case MeldKind.Chi:
    case MeldKind.Pon:
      return 3;
    case MeldKind.Daiminkan:
    case MeldKind.Kakan:
    case MeldKind.Ankan:
      return 4;
    default: {
      const unreachable: never = kind;
      throw new Error(`unknown meld kind ${String(unreachable)}`);
    }
  }
}

export type MeldedTileOriginCounts = Readonly<Record<MeldedTileOrigin, number>>;

/**
 * Exact count of each {@link MeldedTileOrigin} a {@link Meld} of this kind always has — see the
 * {@link Meld} doc comment for the per-kind composition this encodes.
 */
export function getExpectedMeldedTileOriginCounts(kind: MeldKind): MeldedTileOriginCounts {
  switch (kind) {
    case MeldKind.Chi:
    case MeldKind.Pon:
      return {
        [MeldedTileOrigin.FromHand]: 2,
        [MeldedTileOrigin.FromDiscard]: 1,
        [MeldedTileOrigin.Added]: 0,
      };
    case MeldKind.Daiminkan:
      return {
        [MeldedTileOrigin.FromHand]: 3,
        [MeldedTileOrigin.FromDiscard]: 1,
        [MeldedTileOrigin.Added]: 0,
      };
    case MeldKind.Kakan:
      return {
        [MeldedTileOrigin.FromHand]: 2,
        [MeldedTileOrigin.FromDiscard]: 1,
        [MeldedTileOrigin.Added]: 1,
      };
    case MeldKind.Ankan:
      return {
        [MeldedTileOrigin.FromHand]: 4,
        [MeldedTileOrigin.FromDiscard]: 0,
        [MeldedTileOrigin.Added]: 0,
      };
    default: {
      const unreachable: never = kind;
      throw new Error(`unknown meld kind ${String(unreachable)}`);
    }
  }
}
