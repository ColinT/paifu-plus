import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  type KyokuState,
  type MatchRuleset,
  type OriginalSeat,
  type TileId,
} from '@paifu/riichi-core';
import { AGARI_CANONICAL_TILE_IDS_IN_ORDER } from './agari/agari-canonical-tile-id.js';
import { getAgariTileCountsForHandTileIds } from './agari/agari-tile-counts.js';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from './agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { removeTileFromAgariCounts } from './agari/is-agari-shape-from-counts.js';
import { getTenpaiWaitCanonicalTileIds } from './get-tenpai-wait-canonical-tile-ids.js';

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
  ruleset: MatchRuleset,
): boolean {
  const cacheKey = getTenpaiCacheKey(counts, meldCount);
  const cached = tenpaiCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }
  const isTenpai =
    getTenpaiWaitCanonicalTileIds(counts, meldCount, isChiitoitsuEnabled, ruleset).length > 0;
  tenpaiCache.set(cacheKey, isTenpai);
  return isTenpai;
}

export function getTenpaiWaitCanonicalTileIdsForPlayer(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  ruleset: MatchRuleset,
): readonly TileId[] {
  const player = kyoku.players[originalSeat];
  return getTenpaiWaitCanonicalTileIds(
    getAgariTileCountsForHandTileIds(player.concealedTileIds, ruleset),
    player.melds.length,
    isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode),
    ruleset,
  );
}

/** True when the seat's current concealed tiles wait on at least one catalog tile. */
export function isPlayerTenpai(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  ruleset: MatchRuleset,
): boolean {
  const player = kyoku.players[originalSeat];
  return isThirteenTileTenpaiFromCounts(
    getAgariTileCountsForHandTileIds(player.concealedTileIds, ruleset),
    player.melds.length,
    isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode),
    ruleset,
  );
}

/** True when discarding `tileId` leaves a tenpai 13-tile hand. */
export function isPlayerTenpaiAfterDiscard(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  tileId: TileId,
  ruleset: MatchRuleset,
): boolean {
  const player = kyoku.players[originalSeat];
  const counts = getAgariTileCountsForHandTileIds(player.concealedTileIds, ruleset);
  if (!removeTileFromAgariCounts(counts, tileId, ruleset)) {
    return false;
  }
  return isThirteenTileTenpaiFromCounts(
    counts,
    player.melds.length,
    isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode),
    ruleset,
  );
}

/** Per-seat tenpai at exhaustive draw (`true` = waiting on at least one tile). */
export function getTenpaiOriginalSeatsForKyoku(
  kyoku: KyokuState,
  ruleset: MatchRuleset,
): Record<OriginalSeat, boolean> {
  const isTenpaiByOriginalSeat = {} as Record<OriginalSeat, boolean>;
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    isTenpaiByOriginalSeat[originalSeat] = isPlayerTenpai(kyoku, originalSeat, ruleset);
  }
  return isTenpaiByOriginalSeat;
}

export function getLegalRiichiDiscardTileIds(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  ruleset: MatchRuleset,
): readonly TileId[] {
  const player = kyoku.players[originalSeat];
  const counts = getAgariTileCountsForHandTileIds(player.concealedTileIds, ruleset);
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const meldCount = player.melds.length;
  const legalTileIds: TileId[] = [];
  const seenTileIds = new Set<TileId>();
  for (const tileId of player.concealedTileIds) {
    if (seenTileIds.has(tileId)) {
      continue;
    }
    seenTileIds.add(tileId);
    const canonicalTileId = ruleset.getAgariCanonicalTileId(tileId);
    const currentCount = counts.get(canonicalTileId) ?? 0;
    counts.set(canonicalTileId, currentCount - 1);
    const isTenpai = isThirteenTileTenpaiFromCounts(
      counts,
      meldCount,
      isChiitoitsuEnabled,
      ruleset,
    );
    counts.set(canonicalTileId, currentCount);
    if (isTenpai) {
      legalTileIds.push(tileId);
    }
  }
  return legalTileIds;
}
