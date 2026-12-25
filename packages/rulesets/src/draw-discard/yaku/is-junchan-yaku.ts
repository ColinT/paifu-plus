import type { TileId } from '@paifu/tiles';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import {
  doesAgariMeldGroupTouchTerminalOrHonor,
  getAllMeldGroupsForStandardInterpretation,
} from '../agari/get-standard-interpretation-meld-groups.js';
import { isHonorAgariTile, isTerminalOrHonorAgariTile } from '../agari/agari-tile-sets.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

/** 純全帯幺九 — honors disqualify; otherwise same group rules as chanta (legacy paifu-plus shape). */
export function isJunchanYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  const handTileIds = interpretation.agariHandTileIds;
  if (handTileIds.some((tileId) => isHonorAgariTile(tileId, ruleset))) {
    return false;
  }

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
  return true;
}
