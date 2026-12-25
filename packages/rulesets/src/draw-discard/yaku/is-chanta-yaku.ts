import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import {
  doesAgariMeldGroupTouchTerminalOrHonor,
  getAllMeldGroupsForStandardInterpretation,
} from '../agari/get-standard-interpretation-meld-groups.js';
import type { TileId } from '@paifu/tiles';
import { isHonorAgariTile, isTerminalOrHonorAgariTile } from '../agari/agari-tile-sets.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

/** 混全帯幺九 — requires at least one honor; same per-group shape rules as junchan (legacy paifu-plus). */
export function isChantaYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  const handTileIds = interpretation.agariHandTileIds;
  const allGroups = getAllMeldGroupsForStandardInterpretation(interpretation);
  function isTerminalOrHonor(tileId: TileId): boolean {
    return isTerminalOrHonorAgariTile(tileId, ruleset);
  }

  if (
    !allGroups.every((group) => doesAgariMeldGroupTouchTerminalOrHonor(group, isTerminalOrHonor))
  ) {
    return false;
  }
  if (!allGroups.some((group) => group.kind === AgariMeldGroupKind.Sequence)) {
    return false;
  }
  if (handTileIds.every((tileId) => isTerminalOrHonorAgariTile(tileId, ruleset))) {
    return false;
  }
  if (!handTileIds.some((tileId) => isHonorAgariTile(tileId, ruleset))) {
    return false;
  }
  return true;
}
