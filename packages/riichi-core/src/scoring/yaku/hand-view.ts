import { SetKind } from '../set-kind.js';
import type { ScoringTile } from '../scoring-tile.js';
import { sequenceTilesFromAnchor } from '../scoring-tile.js';
import type { ParsedHand } from './parsed-hand.js';

/** All scoring tiles present in the hand (sets expanded + pair). */
export function expandedScoringTiles(parsed: ParsedHand): readonly ScoringTile[] {
  const out: ScoringTile[] = [parsed.pair, parsed.pair];
  for (const set of parsed.sets) {
    if (set.kind === SetKind.Sequence) {
      const sequence = sequenceTilesFromAnchor(set.anchor);
      if (sequence) out.push(...sequence);
    } else {
      const tileCount = set.kind === SetKind.Kan ? 4 : 3;
      for (let copy = 0; copy < tileCount; copy++) out.push(set.anchor);
    }
  }
  return out;
}
