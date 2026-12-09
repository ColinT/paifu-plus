import type { TileId } from '@paifu/tiles';

export interface PondDiscard {
  tile: TileId;
  isTsumogiri: boolean;
}

export function pondDiscard(tile: TileId, isTsumogiri: boolean): PondDiscard {
  return { tile, isTsumogiri };
}
