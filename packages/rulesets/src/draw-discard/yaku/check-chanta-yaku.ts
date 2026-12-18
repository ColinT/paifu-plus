import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import {
  doesAgariMeldGroupTouchTerminalOrHonor,
  getAllMeldGroupsForStandardInterpretation,
} from '../agari/get-standard-interpretation-meld-groups.js';
import { isHonorAgariTile, isTerminalOrHonorAgariTile } from '../agari/agari-tile-sets.js';
import type { AgariYakuCheckerParams } from './agari-yaku-definition.js';
import { getAgariHandTileIds } from './agari-yaku-context.js';

/** 混全帯幺九 — requires at least one honor; same per-group shape rules as junchan (legacy paifu-plus). */
export function checkChantaYaku(params: AgariYakuCheckerParams): boolean {
  const { context, interpretation } = params;
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  const handTileIds = getAgariHandTileIds(context);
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
  if (!handTileIds.some((tileId) => isHonorAgariTile(tileId))) {
    return false;
  }
  return true;
}
