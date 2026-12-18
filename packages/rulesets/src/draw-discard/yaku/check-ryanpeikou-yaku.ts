import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import type { AgariYakuCheckerForKind } from './agari-yaku-checker.js';

function getConcealedSequenceKey(tiles: readonly TileId[]): string {
  return tiles.join(',');
}

function countDuplicateConcealedSequencePairs(interpretation: StandardAgariInterpretation): number {
  const keys: string[] = [];
  for (const group of interpretation.concealedMeldGroups) {
    if (group.kind !== AgariMeldGroupKind.Sequence) {
      continue;
    }
    keys.push(getConcealedSequenceKey(group.tiles));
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

export const checkRyanpeikouYaku: AgariYakuCheckerForKind<AgariInterpretationKind.Standard> = (
  context,
  interpretation,
): HandEndYakuLine | null => {
  if (context.player.melds.length > 0) {
    return null;
  }
  if (interpretation.concealedMeldGroups.length !== 4) {
    return null;
  }
  if (
    !interpretation.concealedMeldGroups.every((group) => group.kind === AgariMeldGroupKind.Sequence)
  ) {
    return null;
  }
  if (countDuplicateConcealedSequencePairs(interpretation) !== 2) {
    return null;
  }
  return { yaku: Yaku.Ryanpeikou, han: 3 };
};
