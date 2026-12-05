import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';

export function tileToWire(catalog: TileCatalog, tileId: TileId): number {
  return catalog.wireIndex(tileId);
}

export function tileFromWire(catalog: TileCatalog, wire: number): TileId {
  return catalog.fromWireIndex(wire);
}

export function wireTiles(catalog: TileCatalog, tiles: readonly TileId[]): number[] {
  return tiles.map((tileId) => tileToWire(catalog, tileId));
}

export function wireTile(catalog: TileCatalog, tileId: TileId): number {
  return tileToWire(catalog, tileId);
}
