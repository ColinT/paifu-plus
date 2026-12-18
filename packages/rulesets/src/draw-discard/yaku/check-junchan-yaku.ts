import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import {
  doesAgariMeldGroupTouchTerminalOrHonor,
  getAllMeldGroupsForStandardInterpretation,
} from '../agari/get-standard-interpretation-meld-groups.js';
import { isHonorAgariTile, isTerminalOrHonorAgariTile } from '../agari/agari-tile-sets.js';
import type { AgariYakuCheckerForKind } from './agari-yaku-checker.js';
import { getAgariHandTileIds } from './agari-yaku-context.js';

/** 純全帯幺九 — honors disqualify; otherwise same group rules as chanta (legacy paifu-plus shape). */
export const checkJunchanYaku: AgariYakuCheckerForKind<AgariInterpretationKind.Standard> = (
  context,
  interpretation,
): HandEndYakuLine | null => {
  const handTileIds = getAgariHandTileIds(context);
  if (handTileIds.some((tileId) => isHonorAgariTile(tileId))) {
    return null;
  }

  const allGroups = getAllMeldGroupsForStandardInterpretation(interpretation);

  if (
    !allGroups.every((group) =>
      doesAgariMeldGroupTouchTerminalOrHonor(group, isTerminalOrHonorAgariTile),
    )
  ) {
    return null;
  }
  if (!allGroups.some((group) => group.kind === AgariMeldGroupKind.Sequence)) {
    return null;
  }
  if (handTileIds.every((tileId) => isTerminalOrHonorAgariTile(tileId))) {
    return null;
  }

  const isOpen = interpretation.openMeldGroups.length > 0;
  return { yaku: Yaku.Junchan, han: isOpen ? 2 : 3 };
};
