import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-id.js';

/** Catalog plus the full pre-shuffle wall multiset for one kyoku. */
export interface MatchTileset {
  readonly catalog: TileCatalog;
  readonly wall: readonly TileId[];
}
