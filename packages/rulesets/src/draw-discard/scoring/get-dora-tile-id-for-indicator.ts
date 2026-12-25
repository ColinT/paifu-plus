import type { MatchRuleset } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';

export function getDoraTileIdForIndicator(indicatorTileId: TileId, ruleset: MatchRuleset): TileId {
  const canonical = ruleset.getAgariCanonicalTileId(indicatorTileId);
  switch (canonical) {
    case TileId.Man1:
      return TileId.Man2;
    case TileId.Man2:
      return TileId.Man3;
    case TileId.Man3:
      return TileId.Man4;
    case TileId.Man4:
      return TileId.Man5;
    case TileId.Man5:
      return TileId.Man6;
    case TileId.Man6:
      return TileId.Man7;
    case TileId.Man7:
      return TileId.Man8;
    case TileId.Man8:
      return TileId.Man9;
    case TileId.Man9:
      return TileId.Man1;
    case TileId.Pin1:
      return TileId.Pin2;
    case TileId.Pin2:
      return TileId.Pin3;
    case TileId.Pin3:
      return TileId.Pin4;
    case TileId.Pin4:
      return TileId.Pin5;
    case TileId.Pin5:
      return TileId.Pin6;
    case TileId.Pin6:
      return TileId.Pin7;
    case TileId.Pin7:
      return TileId.Pin8;
    case TileId.Pin8:
      return TileId.Pin9;
    case TileId.Pin9:
      return TileId.Pin1;
    case TileId.Sou1:
      return TileId.Sou2;
    case TileId.Sou2:
      return TileId.Sou3;
    case TileId.Sou3:
      return TileId.Sou4;
    case TileId.Sou4:
      return TileId.Sou5;
    case TileId.Sou5:
      return TileId.Sou6;
    case TileId.Sou6:
      return TileId.Sou7;
    case TileId.Sou7:
      return TileId.Sou8;
    case TileId.Sou8:
      return TileId.Sou9;
    case TileId.Sou9:
      return TileId.Sou1;
    case TileId.HonorEast:
      return TileId.HonorSouth;
    case TileId.HonorSouth:
      return TileId.HonorWest;
    case TileId.HonorWest:
      return TileId.HonorNorth;
    case TileId.HonorNorth:
      return TileId.HonorEast;
    case TileId.HonorHaku:
      return TileId.HonorHatsu;
    case TileId.HonorHatsu:
      return TileId.HonorChun;
    case TileId.HonorChun:
      return TileId.HonorHaku;
    default:
      throw new Error(`unsupported dora indicator tile: ${canonical as string}`);
  }
}
