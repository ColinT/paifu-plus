import { SetKind } from '../set-kind.js';
import type { ParsedHand } from './parsed-hand.js';

/** All 34-index tiles present in the hand (sets expanded + pair). */
export function expandedTiles(parsed: ParsedHand): number[] {
  const out: number[] = [parsed.pair, parsed.pair];
  for (const set of parsed.sets) {
    if (set.kind === SetKind.Sequence) {
      out.push(set.start, set.start + 1, set.start + 2);
    } else {
      const tileCount = set.kind === SetKind.Kan ? 4 : 3;
      for (let copy = 0; copy < tileCount; copy++) out.push(set.start);
    }
  }
  return out;
}
