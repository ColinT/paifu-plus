import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { getAgariCanonicalTileId } from '../agari/agari-canonical-tile-id.js';
import type { AgariYakuChecker } from './agari-yaku-checker.js';
import { getAgariHandTileIds } from './agari-yaku-context.js';

const TANYAO_CANONICAL_TILE_IDS: ReadonlySet<TileId> = new Set([
  TileId.Man2,
  TileId.Man3,
  TileId.Man4,
  TileId.Man5,
  TileId.Man6,
  TileId.Man7,
  TileId.Man8,
  TileId.Pin2,
  TileId.Pin3,
  TileId.Pin4,
  TileId.Pin5,
  TileId.Pin6,
  TileId.Pin7,
  TileId.Pin8,
  TileId.Sou2,
  TileId.Sou3,
  TileId.Sou4,
  TileId.Sou5,
  TileId.Sou6,
  TileId.Sou7,
  TileId.Sou8,
]);

export const checkAllSimplesYaku: AgariYakuChecker = (context): HandEndYakuLine | null => {
  const handTileIds = getAgariHandTileIds(context);
  if (handTileIds.length === 0) {
    return null;
  }
  if (
    !handTileIds.every((tileId) => TANYAO_CANONICAL_TILE_IDS.has(getAgariCanonicalTileId(tileId)))
  ) {
    return null;
  }
  return { yaku: Yaku.AllSimples, han: 1 };
};
