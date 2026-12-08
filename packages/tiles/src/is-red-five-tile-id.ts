import { TileId } from './tile-id.js';

/** Native red five tiles in the global {@link TileId} registry. */
export function isRedFiveTileId(tileId: TileId): boolean {
  switch (tileId) {
    case TileId.Man5Red:
    case TileId.Pin5Red:
    case TileId.Sou5Red:
      return true;
    default:
      return false;
  }
}
