import type { TileId } from '@paifu/tiles';

export interface PondDiscard {
  tile: TileId;
  tsumogiri: boolean;
}

export function pondDiscard(tile: TileId, tsumogiri: boolean): PondDiscard {
  return { tile, tsumogiri };
}
