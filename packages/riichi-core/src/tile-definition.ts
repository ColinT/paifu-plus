import type { TileIdentity } from './tile-identity.js';
import type { Tile } from './tile.js';

/** Alias for {@link Tile} — one catalog / wall entry. */
export type TileId = Tile;

/** Visual / ruleset-specific variant on top of a scoring identity. */
export type TileVariant =
  | { readonly kind: 'standard' }
  | { readonly kind: 'red' }
  | { readonly kind: 'custom'; readonly tag: string };

export interface TileDefinition {
  readonly id: TileId;
  readonly identity: TileIdentity;
  readonly variant: TileVariant;
}
