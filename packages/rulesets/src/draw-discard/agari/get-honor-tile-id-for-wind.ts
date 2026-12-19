import { Wind } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';

export function getHonorTileIdForWind(wind: Wind): TileId {
  switch (wind) {
    case Wind.East:
      return TileId.HonorEast;
    case Wind.South:
      return TileId.HonorSouth;
    case Wind.West:
      return TileId.HonorWest;
    case Wind.North:
      return TileId.HonorNorth;
  }
}
