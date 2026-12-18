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

enum JunchanMeldGroupKind {
  Sequence = 'sequence',
  Triplet = 'triplet',
  Pair = 'pair',
}

type JunchanMeldGroup = {
  readonly kind: JunchanMeldGroupKind;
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

function getOpenMeldGroupsForJunchan(
  melds: readonly PlayerOpenMeld[],
): readonly JunchanMeldGroup[] {
  const groups: JunchanMeldGroup[] = [];
  for (const meld of melds) {
    const tileIds = meld.tiles.map((meldTile) => meldTile.tileId);
    if (meld.kind === MeldKind.Chi) {
      groups.push({ kind: JunchanMeldGroupKind.Sequence, tiles: tileIds });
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
        kind: JunchanMeldGroupKind.Triplet,
        tiles: [tripletTileId, tripletTileId, tripletTileId],
      });
    }
  }
  return groups;
}

function doesJunchanMeldGroupTouchTerminalOrHonor(group: JunchanMeldGroup): boolean {
  if (group.kind === JunchanMeldGroupKind.Pair) {
    const pairTileId = group.tiles[0];
    return pairTileId !== undefined && isTerminalOrHonorTile(pairTileId);
  }
  return group.tiles.some((tileId) => isTerminalOrHonorTile(tileId));
}

function extractConcealedSetsForJunchan(
  counts: Map<TileId, number>,
  setsNeeded: number,
  concealedGroups: JunchanMeldGroup[],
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
      kind: JunchanMeldGroupKind.Triplet,
      tiles: [pivotTileId, pivotTileId, pivotTileId],
    });
    if (extractConcealedSetsForJunchan(counts, setsNeeded - 1, concealedGroups)) {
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
        kind: JunchanMeldGroupKind.Sequence,
        tiles: [pivotTileId, middleTileId, endTileId],
      });
      if (extractConcealedSetsForJunchan(counts, setsNeeded - 1, concealedGroups)) {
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

function findConcealedAgariShapeForJunchan(
  counts: Map<TileId, number>,
  concealedSetsNeeded: number,
): {
  readonly pair: JunchanMeldGroup;
  readonly concealedGroups: readonly JunchanMeldGroup[];
} | null {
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
    const concealedGroups: JunchanMeldGroup[] = [];
    const scratch = new Map(working);
    if (extractConcealedSetsForJunchan(scratch, concealedSetsNeeded, concealedGroups)) {
      return {
        pair: {
          kind: JunchanMeldGroupKind.Pair,
          tiles: [pairTileId, pairTileId],
        },
        concealedGroups,
      };
    }
    working.set(pairTileId, pairCount);
  }
  return null;
}

/** 純全帯幺九 — honors disqualify; otherwise same group rules as chanta (legacy paifu-plus shape). */
export const checkJunchanYaku: AgariYakuChecker = (context): HandEndYakuLine | null => {
  const handTileIds = getAgariHandTileIds(context);
  if (handTileIds.some((tileId) => isHonorTile(tileId))) {
    return null;
  }

  const openMeldCount = context.player.melds.length;
  const counts = buildAgariTileCounts(context.player.concealedTileIds, context.extraWinningTileId);
  if (openMeldCount === 0 && isChiitoitsuAgariCounts(counts)) {
    return null;
  }

  const concealedShape = findConcealedAgariShapeForJunchan(counts, 4 - openMeldCount);
  if (concealedShape === null) {
    return null;
  }

  const allGroups: JunchanMeldGroup[] = [
    ...getOpenMeldGroupsForJunchan(context.player.melds),
    ...concealedShape.concealedGroups,
    concealedShape.pair,
  ];

  if (!allGroups.every((group) => doesJunchanMeldGroupTouchTerminalOrHonor(group))) {
    return null;
  }
  if (!allGroups.some((group) => group.kind === JunchanMeldGroupKind.Sequence)) {
    return null;
  }
  if (handTileIds.every((tileId) => isTerminalOrHonorTile(tileId))) {
    return null;
  }

  const isOpen = openMeldCount > 0;
  return { yaku: Yaku.Junchan, han: isOpen ? 2 : 3 };
};
