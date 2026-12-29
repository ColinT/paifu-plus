import type { MatchRuleset } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import {
  addTileToAgariCounts,
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  createEmptyAgariTileCounts,
} from '../agari/agari-canonical-tile-id.js';
import { getTileEquivalentOptions } from '../tile-equivalence.js';
import type { CpuSeatObservation } from './cpu-seat-observation.js';

function addVisibleTileOptions(
  visibleByCanonicalTileId: Map<TileId, number>,
  tileId: TileId,
  ruleset: MatchRuleset,
): void {
  for (const option of getTileEquivalentOptions(tileId)) {
    addTileToAgariCounts(visibleByCanonicalTileId, option, ruleset.getAgariCanonicalTileId);
  }
}

export function getUnseenCanonicalTileCountsForObservation(
  observation: CpuSeatObservation,
  ruleset: MatchRuleset,
): Map<TileId, number> {
  const catalogCountByCanonicalTileId = createEmptyAgariTileCounts();
  for (const tileId of observation.tileCatalog) {
    addTileToAgariCounts(catalogCountByCanonicalTileId, tileId, ruleset.getAgariCanonicalTileId);
  }

  const visibleByCanonicalTileId = createEmptyAgariTileCounts();
  for (const tileId of observation.selfConcealedTileIds) {
    addVisibleTileOptions(visibleByCanonicalTileId, tileId, ruleset);
  }
  for (const opponent of observation.opponents) {
    for (const discard of opponent.discards) {
      addVisibleTileOptions(visibleByCanonicalTileId, discard.tileId, ruleset);
    }
    for (const meld of opponent.melds) {
      for (const meldedTile of meld.tiles) {
        addVisibleTileOptions(visibleByCanonicalTileId, meldedTile.tileId, ruleset);
      }
    }
  }
  for (const meld of observation.selfMelds) {
    for (const meldedTile of meld.tiles) {
      addVisibleTileOptions(visibleByCanonicalTileId, meldedTile.tileId, ruleset);
    }
  }

  const unseenByCanonicalTileId = createEmptyAgariTileCounts();
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const catalogCount = catalogCountByCanonicalTileId.get(canonicalTileId) ?? 0;
    const visible = visibleByCanonicalTileId.get(canonicalTileId) ?? 0;
    unseenByCanonicalTileId.set(canonicalTileId, Math.max(0, catalogCount - visible));
  }
  return unseenByCanonicalTileId;
}
