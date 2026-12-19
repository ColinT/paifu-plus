import type { KyokuState, OriginalSeat, TileId } from '@paifu/riichi-core';
import {
  addTileToAgariCounts,
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  getAgariCanonicalTileId,
} from './agari/agari-canonical-tile-id.js';
import { getAgariTileCountsForHandTileIds } from './agari/agari-tile-counts.js';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from './agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import {
  isAgariShapeFromCountsForChiitoitsuMode,
  removeTileFromAgariCounts,
} from './agari/is-agari-shape-from-counts.js';

const tenpaiCache = new Map<string, boolean>();

function getTenpaiCacheKey(counts: Map<TileId, number>, meldCount: number): string {
  const parts: string[] = [String(meldCount)];
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    parts.push(String(counts.get(canonicalTileId) ?? 0));
  }
  return parts.join(',');
}

function isThirteenTileTenpaiFromCounts(
  counts: Map<TileId, number>,
  meldCount: number,
  isChiitoitsuEnabled: boolean,
): boolean {
  const cacheKey = getTenpaiCacheKey(counts, meldCount);
  const cached = tenpaiCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }
  let isTenpai = false;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const currentCount = counts.get(canonicalTileId) ?? 0;
    if (currentCount >= 4) {
      continue;
    }
    addTileToAgariCounts(counts, canonicalTileId);
    const isAgari = isAgariShapeFromCountsForChiitoitsuMode(counts, meldCount, isChiitoitsuEnabled);
    counts.set(canonicalTileId, currentCount);
    if (isAgari) {
      isTenpai = true;
      break;
    }
  }
  tenpaiCache.set(cacheKey, isTenpai);
  return isTenpai;
}

/** True when the seat's current concealed tiles wait on at least one catalog tile. */
export function isPlayerTenpai(kyoku: KyokuState, originalSeat: OriginalSeat): boolean {
  const player = kyoku.players[originalSeat];
  return isThirteenTileTenpaiFromCounts(
    getAgariTileCountsForHandTileIds(player.concealedTileIds),
    player.melds.length,
    isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode),
  );
}

/** True when discarding `tileId` leaves a tenpai 13-tile hand. */
export function isPlayerTenpaiAfterDiscard(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  tileId: TileId,
): boolean {
  const player = kyoku.players[originalSeat];
  const counts = getAgariTileCountsForHandTileIds(player.concealedTileIds);
  if (!removeTileFromAgariCounts(counts, tileId)) {
    return false;
  }
  return isThirteenTileTenpaiFromCounts(
    counts,
    player.melds.length,
    isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode),
  );
}

export function getLegalRiichiDiscardTileIds(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
): readonly TileId[] {
  const player = kyoku.players[originalSeat];
  const counts = getAgariTileCountsForHandTileIds(player.concealedTileIds);
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const meldCount = player.melds.length;
  const legalTileIds: TileId[] = [];
  const seenTileIds = new Set<TileId>();
  for (const tileId of player.concealedTileIds) {
    if (seenTileIds.has(tileId)) {
      continue;
    }
    seenTileIds.add(tileId);
    const canonicalTileId = getAgariCanonicalTileId(tileId);
    const currentCount = counts.get(canonicalTileId) ?? 0;
    counts.set(canonicalTileId, currentCount - 1);
    const isTenpai = isThirteenTileTenpaiFromCounts(counts, meldCount, isChiitoitsuEnabled);
    counts.set(canonicalTileId, currentCount);
    if (isTenpai) {
      legalTileIds.push(tileId);
    }
  }
  return legalTileIds;
}
