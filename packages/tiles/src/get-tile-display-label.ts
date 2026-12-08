import { TileId } from './tile-id.js';

/** Full words for table UI (not abbreviated suit letters). */
const TILE_DISPLAY_LABEL_BY_ID: Record<TileId, string> = {
  [TileId.Man1]: '1 Man',
  [TileId.Man2]: '2 Man',
  [TileId.Man3]: '3 Man',
  [TileId.Man4]: '4 Man',
  [TileId.Man5]: '5 Man',
  [TileId.Man5Red]: 'Red 5 Man',
  [TileId.Man6]: '6 Man',
  [TileId.Man7]: '7 Man',
  [TileId.Man8]: '8 Man',
  [TileId.Man9]: '9 Man',
  [TileId.Pin1]: '1 Pin',
  [TileId.Pin2]: '2 Pin',
  [TileId.Pin3]: '3 Pin',
  [TileId.Pin4]: '4 Pin',
  [TileId.Pin5]: '5 Pin',
  [TileId.Pin5Red]: 'Red 5 Pin',
  [TileId.Pin6]: '6 Pin',
  [TileId.Pin7]: '7 Pin',
  [TileId.Pin8]: '8 Pin',
  [TileId.Pin9]: '9 Pin',
  [TileId.Sou1]: '1 Sou',
  [TileId.Sou2]: '2 Sou',
  [TileId.Sou3]: '3 Sou',
  [TileId.Sou4]: '4 Sou',
  [TileId.Sou5]: '5 Sou',
  [TileId.Sou5Red]: 'Red 5 Sou',
  [TileId.Sou6]: '6 Sou',
  [TileId.Sou7]: '7 Sou',
  [TileId.Sou8]: '8 Sou',
  [TileId.Sou9]: '9 Sou',
  [TileId.HonorEast]: 'East',
  [TileId.HonorSouth]: 'South',
  [TileId.HonorWest]: 'West',
  [TileId.HonorNorth]: 'North',
  [TileId.HonorHaku]: 'Haku',
  [TileId.HonorHatsu]: 'Hatsu',
  [TileId.HonorChun]: 'Chun',
};

export function getTileDisplayLabel(tileId: TileId): string {
  return TILE_DISPLAY_LABEL_BY_ID[tileId];
}
