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

/** 混全帯幺九 — requires at least one honor; same per-group shape rules as junchan (legacy paifu-plus). */
export const checkChantaYaku: AgariYakuCheckerForKind<AgariInterpretationKind.Standard> = (
  context,
  interpretation,
): HandEndYakuLine | null => {
  const handTileIds = getAgariHandTileIds(context);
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
  if (!handTileIds.some((tileId) => isHonorAgariTile(tileId))) {
    return null;
  }

  const isOpen = interpretation.openMeldGroups.length > 0;
  return { yaku: Yaku.Chanta, han: isOpen ? 1 : 2 };
};
