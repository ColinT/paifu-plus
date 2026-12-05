import type { TileCode } from './tiles.js';
import { normalizeTile } from './tiles.js';

export interface PondDiscard {
  tile: TileCode;
  tsumogiri: boolean;
}

export function pondDiscard(tile: TileCode, tsumogiri: boolean): PondDiscard {
  return { tile, tsumogiri };
}
