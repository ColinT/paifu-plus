import type { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { isMenzenAgariInterpretation } from '../agari/is-menzen-agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

function getConcealedSequenceKey(tiles: readonly TileId[]): string {
  return tiles.join(',');
}

function getDuplicateConcealedSequencePairCount(
  interpretation: StandardAgariInterpretation,
): number {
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

export function isIipeikouYaku(
  interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  if (!isMenzenAgariInterpretation(interpretation)) {
    return false;
  }
  return getDuplicateConcealedSequencePairCount(interpretation) === 1;
}
