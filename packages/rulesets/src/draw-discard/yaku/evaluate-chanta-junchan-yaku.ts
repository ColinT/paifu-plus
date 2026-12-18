import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import { buildAgariTileCounts, isChiitoitsuAgariCounts } from '../agari/agari-tile-counts.js';
import {
  AgariYakuMeldGroupKind,
  getAgariYakuMeldGroupsFromOpenMelds,
} from './agari-yaku-meld-group.js';
import {
  getCanonicalAgariTileId,
  isHonorCanonicalTile,
  isTerminalOrHonorCanonicalTile,
} from './agari-yaku-tile-sets.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { getAgariHandTileIds } from './agari-yaku-hand-tiles.js';
import { findStandardAgariShapeForYaku } from './find-standard-agari-shape-for-yaku.js';
import type { AgariYakuMeldGroup } from './agari-yaku-meld-group.js';

function doesMeldGroupContainTerminalOrHonor(group: AgariYakuMeldGroup): boolean {
  if (group.kind === AgariYakuMeldGroupKind.Pair) {
    const pairTileId = group.tiles[0];
    return pairTileId !== undefined && isTerminalOrHonorCanonicalTile(pairTileId);
  }
  return group.tiles.some((tileId) => isTerminalOrHonorCanonicalTile(tileId));
}

function doesShapeSatisfyChantaJunchanCore(
  groups: readonly AgariYakuMeldGroup[],
  handTileIds: readonly TileId[],
): { readonly kind: 'chanta' } | { readonly kind: 'junchan' } | null {
  if (!groups.every((group) => doesMeldGroupContainTerminalOrHonor(group))) {
    return null;
  }
  const hasSequence = groups.some((group) => group.kind === AgariYakuMeldGroupKind.Sequence);
  if (!hasSequence) {
    return null;
  }
  const canonicalHand = handTileIds.map((tileId) => getCanonicalAgariTileId(tileId));
  if (canonicalHand.every((tileId) => isTerminalOrHonorCanonicalTile(tileId))) {
    return null;
  }
  const hasHonor = canonicalHand.some((tileId) => isHonorCanonicalTile(tileId));
  if (hasHonor) {
    return { kind: 'chanta' };
  }
  return { kind: 'junchan' };
}

/**
 * 混全帯幺九 / 純全帯幺九 — same decomposition rules as legacy paifu-plus shape detection:
 * every group (open meld, concealed meld, pair) touches a terminal or honor; at least one sequence;
 * not every tile is terminal/honor; junchan when the hand has no honors.
 */
export function evaluateChantaOrJunchanYakuLine(context: AgariYakuContext): HandEndYakuLine | null {
  const openMeldCount = context.player.melds.length;
  const counts = buildAgariTileCounts(context.player.concealedTileIds, context.extraWinningTileId);
  if (openMeldCount === 0 && isChiitoitsuAgariCounts(counts)) {
    return null;
  }
  const concealedSetsNeeded = 4 - openMeldCount;
  const concealedShape = findStandardAgariShapeForYaku(counts, concealedSetsNeeded);
  if (concealedShape === null) {
    return null;
  }
  const openGroups = getAgariYakuMeldGroupsFromOpenMelds(context.player.melds);
  const allGroups: AgariYakuMeldGroup[] = [
    ...openGroups,
    ...concealedShape.concealedGroups,
    concealedShape.pair,
  ];
  const handTileIds = getAgariHandTileIds(context);
  const variant = doesShapeSatisfyChantaJunchanCore(allGroups, handTileIds);
  if (variant === null) {
    return null;
  }
  const isOpen = openMeldCount > 0;
  if (variant.kind === 'chanta') {
    return { yaku: Yaku.Chanta, han: isOpen ? 1 : 2 };
  }
  return { yaku: Yaku.Junchan, han: isOpen ? 2 : 3 };
}
