import type { TileId } from '@paifu/tiles';

export interface PondDiscard {
  tileId: TileId;
  isTsumogiri: boolean;
}

export function pondDiscard(tileId: TileId, isTsumogiri: boolean): PondDiscard {
  return { tileId, isTsumogiri };
}
