import type { TileId } from '@paifu/tiles';
import { LADDER_YONMA_RED_TILE_IDS } from '../yonma-ladder-catalog.js';
import { getAkaDoraHanForHandTileIds } from './get-dora-han.js';

export function getLadderYonmaAkaDoraHan(handTileIds: readonly TileId[]): number {
  return getAkaDoraHanForHandTileIds(handTileIds, LADDER_YONMA_RED_TILE_IDS);
}
