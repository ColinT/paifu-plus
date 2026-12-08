import { TileId } from './tile-id.js';

/**
 * Basename of bundled paifu-plus face SVGs (`apps/paifu-plus/src/assets/tiles`).
 * Red fives use pre-generated aka art (115/125/135), same as paifu-plus `tileImage`.
 */
export function getTileFaceAssetBasename(tileId: TileId): string {
  switch (tileId) {
    case TileId.Man1:
      return '11';
    case TileId.Man2:
      return '12';
    case TileId.Man3:
      return '13';
    case TileId.Man4:
      return '14';
    case TileId.Man5:
      return '15';
    case TileId.Man5Red:
      return '115';
    case TileId.Man6:
      return '16';
    case TileId.Man7:
      return '17';
    case TileId.Man8:
      return '18';
    case TileId.Man9:
      return '19';
    case TileId.Pin1:
      return '21';
    case TileId.Pin2:
      return '22';
    case TileId.Pin3:
      return '23';
    case TileId.Pin4:
      return '24';
    case TileId.Pin5:
      return '25';
    case TileId.Pin5Red:
      return '125';
    case TileId.Pin6:
      return '26';
    case TileId.Pin7:
      return '27';
    case TileId.Pin8:
      return '28';
    case TileId.Pin9:
      return '29';
    case TileId.Sou1:
      return '31';
    case TileId.Sou2:
      return '32';
    case TileId.Sou3:
      return '33';
    case TileId.Sou4:
      return '34';
    case TileId.Sou5:
      return '35';
    case TileId.Sou5Red:
      return '135';
    case TileId.Sou6:
      return '36';
    case TileId.Sou7:
      return '37';
    case TileId.Sou8:
      return '38';
    case TileId.Sou9:
      return '39';
    case TileId.HonorEast:
      return '41';
    case TileId.HonorSouth:
      return '42';
    case TileId.HonorWest:
      return '43';
    case TileId.HonorNorth:
      return '44';
    case TileId.HonorHaku:
      return '45';
    case TileId.HonorHatsu:
      return '46';
    case TileId.HonorChun:
      return '47';
  }
}
