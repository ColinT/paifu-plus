import { MeldKind, Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import type { PlayerOpenMeld } from '@paifu/riichi-core';
import {
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  getAgariCanonicalTileId,
  getNumberedSuitSequenceTripleAfter,
} from '../agari/agari-canonical-tile-id.js';
import { buildAgariTileCounts, isChiitoitsuAgariCounts } from '../agari/agari-tile-counts.js';
import type { AgariYakuChecker } from './agari-yaku-checker.js';
import { getAgariHandTileIds } from './agari-yaku-context.js';

enum ChantaMeldGroupKind {
  Sequence = 'sequence',
  Triplet = 'triplet',
  Pair = 'pair',
}

type ChantaMeldGroup = {
  readonly kind: ChantaMeldGroupKind;
  readonly tiles: readonly TileId[];
};

const HONOR_TILE_IDS: ReadonlySet<TileId> = new Set([
  TileId.HonorEast,
  TileId.HonorSouth,
  TileId.HonorWest,
  TileId.HonorNorth,
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
]);

const TERMINAL_TILE_IDS: ReadonlySet<TileId> = new Set([
  TileId.Man1,
  TileId.Man9,
  TileId.Pin1,
  TileId.Pin9,
  TileId.Sou1,
  TileId.Sou9,
]);

function isTerminalOrHonorTile(tileId: TileId): boolean {
  const canonical = getAgariCanonicalTileId(tileId);
  return TERMINAL_TILE_IDS.has(canonical) || HONOR_TILE_IDS.has(canonical);
}

function isHonorTile(tileId: TileId): boolean {
  return HONOR_TILE_IDS.has(getAgariCanonicalTileId(tileId));
}

function getOpenMeldGroupsForChanta(melds: readonly PlayerOpenMeld[]): readonly ChantaMeldGroup[] {
  const groups: ChantaMeldGroup[] = [];
  for (const meld of melds) {
    const tileIds = meld.tiles.map((meldTile) => meldTile.tileId);
    if (meld.kind === MeldKind.Chi) {
      groups.push({ kind: ChantaMeldGroupKind.Sequence, tiles: tileIds });
      continue;
    }
    if (
      meld.kind === MeldKind.Pon ||
      meld.kind === MeldKind.Daiminkan ||
      meld.kind === MeldKind.Kakan ||
      meld.kind === MeldKind.Ankan
    ) {
      const tripletTileId = tileIds[0];
      if (tripletTileId === undefined) {
        continue;
      }
      groups.push({
        kind: ChantaMeldGroupKind.Triplet,
        tiles: [tripletTileId, tripletTileId, tripletTileId],
      });
    }
  }
  return groups;
}

function doesChantaMeldGroupTouchTerminalOrHonor(group: ChantaMeldGroup): boolean {
  if (group.kind === ChantaMeldGroupKind.Pair) {
    const pairTileId = group.tiles[0];
    return pairTileId !== undefined && isTerminalOrHonorTile(pairTileId);
  }
  return group.tiles.some((tileId) => isTerminalOrHonorTile(tileId));
}

function extractConcealedSetsForChanta(
  counts: Map<TileId, number>,
  setsNeeded: number,
  concealedGroups: ChantaMeldGroup[],
): boolean {
  if (setsNeeded === 0) {
    return AGARI_CANONICAL_TILE_IDS_IN_ORDER.every(
      (canonicalTileId) => (counts.get(canonicalTileId) ?? 0) === 0,
    );
  }
  let pivotTileId: TileId | null = null;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    if ((counts.get(canonicalTileId) ?? 0) > 0) {
      pivotTileId = canonicalTileId;
      break;
    }
  }
  if (pivotTileId === null) {
    return false;
  }

  const pivotCount = counts.get(pivotTileId) ?? 0;
  if (pivotCount >= 3) {
    counts.set(pivotTileId, pivotCount - 3);
    concealedGroups.push({
      kind: ChantaMeldGroupKind.Triplet,
      tiles: [pivotTileId, pivotTileId, pivotTileId],
    });
    if (extractConcealedSetsForChanta(counts, setsNeeded - 1, concealedGroups)) {
      return true;
    }
    concealedGroups.pop();
    counts.set(pivotTileId, pivotCount);
  }

  const sequenceTriple = getNumberedSuitSequenceTripleAfter(pivotTileId);
  if (sequenceTriple !== null) {
    const [, middleTileId, endTileId] = sequenceTriple;
    const middleCount = counts.get(middleTileId) ?? 0;
    const endCount = counts.get(endTileId) ?? 0;
    if (pivotCount > 0 && middleCount > 0 && endCount > 0) {
      counts.set(pivotTileId, pivotCount - 1);
      counts.set(middleTileId, middleCount - 1);
      counts.set(endTileId, endCount - 1);
      concealedGroups.push({
        kind: ChantaMeldGroupKind.Sequence,
        tiles: [pivotTileId, middleTileId, endTileId],
      });
      if (extractConcealedSetsForChanta(counts, setsNeeded - 1, concealedGroups)) {
        return true;
      }
      concealedGroups.pop();
      counts.set(pivotTileId, pivotCount);
      counts.set(middleTileId, middleCount);
      counts.set(endTileId, endCount);
    }
  }

  return false;
}

function findConcealedAgariShapeForChanta(
  counts: Map<TileId, number>,
  concealedSetsNeeded: number,
): { readonly pair: ChantaMeldGroup; readonly concealedGroups: readonly ChantaMeldGroup[] } | null {
  if (concealedSetsNeeded < 0) {
    return null;
  }
  const working = new Map(counts);
  for (const pairTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const pairCount = working.get(pairTileId) ?? 0;
    if (pairCount < 2) {
      continue;
    }
    working.set(pairTileId, pairCount - 2);
    const concealedGroups: ChantaMeldGroup[] = [];
    const scratch = new Map(working);
    if (extractConcealedSetsForChanta(scratch, concealedSetsNeeded, concealedGroups)) {
      return {
        pair: {
          kind: ChantaMeldGroupKind.Pair,
          tiles: [pairTileId, pairTileId],
        },
        concealedGroups,
      };
    }
    working.set(pairTileId, pairCount);
  }
  return null;
}

/** 混全帯幺九 — requires at least one honor; same per-group shape rules as junchan (legacy paifu-plus). */
export const checkChantaYaku: AgariYakuChecker = (context): HandEndYakuLine | null => {
  const handTileIds = getAgariHandTileIds(context);

  const openMeldCount = context.player.melds.length;
  const counts = buildAgariTileCounts(context.player.concealedTileIds, context.extraWinningTileId);
  if (openMeldCount === 0 && isChiitoitsuAgariCounts(counts)) {
    return null;
  }

  const concealedShape = findConcealedAgariShapeForChanta(counts, 4 - openMeldCount);
  if (concealedShape === null) {
    return null;
  }

  const allGroups: ChantaMeldGroup[] = [
    ...getOpenMeldGroupsForChanta(context.player.melds),
    ...concealedShape.concealedGroups,
    concealedShape.pair,
  ];

  if (!allGroups.every((group) => doesChantaMeldGroupTouchTerminalOrHonor(group))) {
    return null;
  }
  if (!allGroups.some((group) => group.kind === ChantaMeldGroupKind.Sequence)) {
    return null;
  }
  if (handTileIds.every((tileId) => isTerminalOrHonorTile(tileId))) {
    return null;
  }
  if (!handTileIds.some((tileId) => isHonorTile(tileId))) {
    return null;
  }

  const isOpen = openMeldCount > 0;
  return { yaku: Yaku.Chanta, han: isOpen ? 1 : 2 };
};
