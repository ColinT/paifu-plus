import { TileId } from '@paifu/tiles';

/** 34-type agari bucket (suits 0–26, honors 27–33); red fives share rank with plain fives. */
export function getAgariTileIndex(tileId: TileId): number {
  switch (tileId) {
    case TileId.Man1:
      return 0;
    case TileId.Man2:
      return 1;
    case TileId.Man3:
      return 2;
    case TileId.Man4:
      return 3;
    case TileId.Man5:
    case TileId.Man5Red:
      return 4;
    case TileId.Man6:
      return 5;
    case TileId.Man7:
      return 6;
    case TileId.Man8:
      return 7;
    case TileId.Man9:
      return 8;
    case TileId.Pin1:
      return 9;
    case TileId.Pin2:
      return 10;
    case TileId.Pin3:
      return 11;
    case TileId.Pin4:
      return 12;
    case TileId.Pin5:
    case TileId.Pin5Red:
      return 13;
    case TileId.Pin6:
      return 14;
    case TileId.Pin7:
      return 15;
    case TileId.Pin8:
      return 16;
    case TileId.Pin9:
      return 17;
    case TileId.Sou1:
      return 18;
    case TileId.Sou2:
      return 19;
    case TileId.Sou3:
      return 20;
    case TileId.Sou4:
      return 21;
    case TileId.Sou5:
    case TileId.Sou5Red:
      return 22;
    case TileId.Sou6:
      return 23;
    case TileId.Sou7:
      return 24;
    case TileId.Sou8:
      return 25;
    case TileId.Sou9:
      return 26;
    case TileId.HonorEast:
      return 27;
    case TileId.HonorSouth:
      return 28;
    case TileId.HonorWest:
      return 29;
    case TileId.HonorNorth:
      return 30;
    case TileId.HonorHaku:
      return 31;
    case TileId.HonorHatsu:
      return 32;
    case TileId.HonorChun:
      return 33;
    default: {
      const unreachable: never = tileId;
      throw new Error(`unknown tile id for agari index: ${unreachable as string}`);
    }
  }
}
