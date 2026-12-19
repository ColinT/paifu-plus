import type { TileId } from '@paifu/tiles';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import {
  doesAgariMeldGroupTouchTerminalOrHonor,
  getAllMeldGroupsForStandardInterpretation,
} from '../agari/get-standard-interpretation-meld-groups.js';
import { getStandardAgariInterpretationsForHandTiles } from '../agari/get-standard-agari-interpretations-for-hand-tiles.js';
import { getHandTileIdsFromHandTiles } from '../agari/get-hand-tile-ids-from-hand-tiles.js';
import { isHonorAgariTile, isTerminalOrHonorAgariTile } from '../agari/agari-tile-sets.js';
import type { StandardAgariInterpretation } from '../agari/agari-interpretation.js';
import type { HandTile } from '../agari/hand-tile.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

function isJunchanYakuForStandardInterpretation(
  interpretation: StandardAgariInterpretation,
  handTileIds: readonly TileId[],
): boolean {
  if (handTileIds.some((tileId) => isHonorAgariTile(tileId))) {
    return false;
  }

  const allGroups = getAllMeldGroupsForStandardInterpretation(interpretation);

  if (
    !allGroups.every((group) =>
      doesAgariMeldGroupTouchTerminalOrHonor(group, isTerminalOrHonorAgariTile),
    )
  ) {
    return false;
  }
  if (!allGroups.some((group) => group.kind === AgariMeldGroupKind.Sequence)) {
    return false;
  }
  if (handTileIds.every((tileId) => isTerminalOrHonorAgariTile(tileId))) {
    return false;
  }
  return true;
}

/** 純全帯幺九 — honors disqualify; otherwise same group rules as chanta (legacy paifu-plus shape). */
export function isJunchanYaku(
  handTiles: readonly HandTile[],
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  const handTileIds = getHandTileIdsFromHandTiles(handTiles);
  return getStandardAgariInterpretationsForHandTiles(handTiles, context).some((interpretation) =>
    isJunchanYakuForStandardInterpretation(interpretation, handTileIds),
  );
}
