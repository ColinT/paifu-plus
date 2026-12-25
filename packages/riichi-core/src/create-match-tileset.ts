import { TileCatalog } from './tile-catalog.js';
import type { MatchTileset } from './match-tileset.js';
import type { TileId } from '@paifu/tiles';

export function createMatchTileset(options: {
  readonly catalogTileIds: readonly TileId[];
  readonly wallTileIds: readonly TileId[];
}): MatchTileset {
  return {
    catalog: new TileCatalog(options.catalogTileIds),
    wallTileIds: [...options.wallTileIds],
  };
}
