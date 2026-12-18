import { TileId } from '@paifu/tiles';

export enum AgariTileKind {
  Simple = 'simple',
  Terminal = 'terminal',
  Honor = 'honor',
}

export function getAgariTileKind(tileId: TileId): AgariTileKind {
  switch (tileId) {
    case TileId.Man1:
    case TileId.Man9:
    case TileId.Pin1:
    case TileId.Pin9:
    case TileId.Sou1:
    case TileId.Sou9:
      return AgariTileKind.Terminal;
    case TileId.HonorEast:
    case TileId.HonorSouth:
    case TileId.HonorWest:
    case TileId.HonorNorth:
    case TileId.HonorHaku:
    case TileId.HonorHatsu:
    case TileId.HonorChun:
      return AgariTileKind.Honor;
    case TileId.Man2:
    case TileId.Man3:
    case TileId.Man4:
    case TileId.Man5:
    case TileId.Man5Red:
    case TileId.Man6:
    case TileId.Man7:
    case TileId.Man8:
    case TileId.Pin2:
    case TileId.Pin3:
    case TileId.Pin4:
    case TileId.Pin5:
    case TileId.Pin5Red:
    case TileId.Pin6:
    case TileId.Pin7:
    case TileId.Pin8:
    case TileId.Sou2:
    case TileId.Sou3:
    case TileId.Sou4:
    case TileId.Sou5:
    case TileId.Sou5Red:
    case TileId.Sou6:
    case TileId.Sou7:
    case TileId.Sou8:
      return AgariTileKind.Simple;
    default:
      throw new Error(`tile id is outside the agari yaku tile set: ${tileId as string}`);
  }
}

export function isSimpleAgariTile(tileId: TileId): boolean {
  return getAgariTileKind(tileId) === AgariTileKind.Simple;
}
