import type { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import { getStandardAgariInterpretationsForYakuContext } from '../agari/get-standard-agari-interpretations-for-yaku-context.js';
import { HandTileExposure, type HandTile } from '../agari/hand-tile.js';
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

function isIipeikouYakuForStandardInterpretation(
  interpretation: StandardAgariInterpretation,
): boolean {
  return getDuplicateConcealedSequencePairCount(interpretation) === 1;
}

export function isIipeikouYaku(
  handTiles: readonly HandTile[],
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  if (handTiles.some((handTile) => handTile.exposure === HandTileExposure.Open)) {
    return false;
  }
  return getStandardAgariInterpretationsForYakuContext(context).some((interpretation) =>
    isIipeikouYakuForStandardInterpretation(interpretation),
  );
}
