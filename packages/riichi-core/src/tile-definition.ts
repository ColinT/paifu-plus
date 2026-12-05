import type { TileIdentity } from './tile-identity.js';

/** Stable id for one tile definition in a match catalog (wire-serialized as catalog index). */
export type TileId = string;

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
