import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import {
  doesAgariMeldGroupTouchTerminalOrHonor,
  getAllMeldGroupsForStandardInterpretation,
} from '../agari/get-standard-interpretation-meld-groups.js';
import { getStandardAgariInterpretationsForYakuContext } from '../agari/get-standard-agari-interpretations-for-yaku-context.js';
import { isHonorAgariTile, isTerminalOrHonorAgariTile } from '../agari/agari-tile-sets.js';
import type { StandardAgariInterpretation } from '../agari/agari-interpretation.js';
import type { HandTile } from '../agari/hand-tile.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

function isChantaYakuForStandardInterpretation(
  interpretation: StandardAgariInterpretation,
): boolean {
  const handTileIds = interpretation.agariHandTileIds;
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

/** 混全帯幺九 — requires at least one honor; same per-group shape rules as junchan (legacy paifu-plus). */
export function isChantaYaku(
  _handTiles: readonly HandTile[],
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  return getStandardAgariInterpretationsForYakuContext(context).some((interpretation) =>
    isChantaYakuForStandardInterpretation(interpretation),
  );
}
