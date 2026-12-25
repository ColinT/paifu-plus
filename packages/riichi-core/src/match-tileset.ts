import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from '@paifu/tiles';

/** Catalog plus the full pre-shuffle wall multiset for one kyoku. */
export interface MatchTileset {
  readonly catalog: TileCatalog;
  readonly wallTileIds: readonly TileId[];
  /** Catalog members that score as aka dora when held in hand; explicit per preset. */
  readonly akaDoraTileIds: readonly TileId[];
}
