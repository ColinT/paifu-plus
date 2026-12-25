import { TileCatalog } from './tile-catalog.js';
import type { MatchTileset } from './match-tileset.js';
import type { TileId } from '@paifu/tiles';

export function createMatchTileset(options: {
  readonly catalogTileIds: readonly TileId[];
  readonly wallTileIds: readonly TileId[];
  readonly akaDoraTileIds: readonly TileId[];
}): MatchTileset {
  const catalog = new TileCatalog(options.catalogTileIds);
  const catalogMembership = new Set(catalog.definitionTileIds);
  for (const akaDoraTileId of options.akaDoraTileIds) {
    if (!catalogMembership.has(akaDoraTileId)) {
      throw new Error(`akaDoraTileIds entry "${akaDoraTileId as string}" is not in tile catalog`);
    }
  }
  return {
    catalog,
    wallTileIds: [...options.wallTileIds],
    akaDoraTileIds: [...options.akaDoraTileIds],
  };
}
