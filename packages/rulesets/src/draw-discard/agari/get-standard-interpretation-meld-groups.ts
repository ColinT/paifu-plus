import type { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';
import type { AgariMeldGroup } from './agari-meld-group.js';

export function getAllMeldGroupsForStandardInterpretation(
  interpretation: StandardAgariInterpretation,
): readonly AgariMeldGroup[] {
  const pairGroup: AgariMeldGroup = {
    kind: AgariMeldGroupKind.Pair,
    tiles: [interpretation.pairTileId, interpretation.pairTileId],
  };
  return [...interpretation.openMeldGroups, ...interpretation.concealedMeldGroups, pairGroup];
}

export function doesAgariMeldGroupTouchTerminalOrHonor(
  group: AgariMeldGroup,
  isTerminalOrHonor: (tileId: TileId) => boolean,
): boolean {
  if (group.kind === AgariMeldGroupKind.Pair) {
    const pairTileId = group.tiles[0];
    return pairTileId !== undefined && isTerminalOrHonor(pairTileId);
  }
  return group.tiles.some((tileId) => isTerminalOrHonor(tileId));
}
