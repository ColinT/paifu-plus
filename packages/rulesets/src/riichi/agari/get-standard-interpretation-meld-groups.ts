import type { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';
import type { AgariMeldGroup } from './agari-meld-group.js';

export function getAllMeldGroupsForStandardInterpretation(
  interpretation: StandardAgariInterpretation,
): readonly AgariMeldGroup[] {
  const pairGroup: AgariMeldGroup = {
    kind: AgariMeldGroupKind.Pair,
    tileIds: [interpretation.pairTileId, interpretation.pairTileId],
  };
  return [...interpretation.openMeldGroups, ...interpretation.concealedMeldGroups, pairGroup];
}

function getConcealedSequenceKey(tileIds: readonly TileId[]): string {
  return tileIds.join(',');
}

export function getDuplicateConcealedSequencePairCountForStandardInterpretation(
  interpretation: StandardAgariInterpretation,
): number {
  const keys: string[] = [];
  for (const group of interpretation.concealedMeldGroups) {
    if (group.kind !== AgariMeldGroupKind.Sequence) {
      continue;
    }
    keys.push(getConcealedSequenceKey(group.tileIds));
  }
  const counts = new Map<string, number>();
  for (const key of keys) {
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let pairs = 0;
  for (const count of counts.values()) {
    pairs += Math.floor(count / 2);
  }
  return pairs;
}

export function doesAgariMeldGroupTouchTerminalOrHonor(
  group: AgariMeldGroup,
  isTerminalOrHonor: (tileId: TileId) => boolean,
): boolean {
  if (group.kind === AgariMeldGroupKind.Pair) {
    const pairTileId = group.tileIds[0];
    return pairTileId !== undefined && isTerminalOrHonor(pairTileId);
  }
  return group.tileIds.some((tileId) => isTerminalOrHonor(tileId));
}
