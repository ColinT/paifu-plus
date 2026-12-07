import type { TileId } from './tile-id.js';

export interface PondDiscard {
  tile: TileId;
  tsumogiri: boolean;
}

export function pondDiscard(tile: TileId, tsumogiri: boolean): PondDiscard {
  return { tile, tsumogiri };
}
