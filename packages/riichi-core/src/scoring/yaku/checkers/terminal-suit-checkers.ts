import {
  isHonorScoringTile,
  isTerminalOrHonorScoringTile,
  isTerminalScoringTile,
} from '../../scoring-tile.js';
import { SetKind } from '../../set-kind.js';
import { Yaku } from '@paifu/game-protocol';
import type { FullSet } from '../../types.js';
import type { ScoringTile } from '../../scoring-tile.js';
import type { ScoringShapePolicy } from '../../../scoring-shape-policy.js';
import type { YakuChecker } from '../yaku-checker.js';
import type { YakuCheckContext } from '../context.js';

function tilesInSet(set: FullSet, shape: ScoringShapePolicy): ScoringTile[] {
  if (set.kind === SetKind.Sequence) {
    const sequence = shape.sequenceFromAnchor(set.anchor);
    return sequence ? [...sequence] : [set.anchor];
  }
  return [set.anchor];
}

export const honroutouChecker: YakuChecker = {
  yaku: Yaku.AllTerminalsAndHonors,
  matchCount({ tiles, triplets }) {
    return tiles.every(isTerminalOrHonorScoringTile) && triplets.length === 4 ? 1 : 0;
  },
};

export const chantaChecker: YakuChecker = {
  yaku: Yaku.Chanta,
  matchCount(context) {
    return chantaLikeMatch(context, true);
  },
};

export const junchanChecker: YakuChecker = {
  yaku: Yaku.Junchan,
  matchCount(context) {
    return chantaLikeMatch(context, false);
  },
};

function chantaLikeMatch(context: YakuCheckContext, allowHonor: boolean): number {
  const { parsed, sequences, tiles, shape } = context;
  const groups: ScoringTile[][] = [[parsed.pair]];
  for (const set of parsed.sets) groups.push(tilesInSet(set, shape));
  const everyHasTermOrHonor = groups.every((group) => group.some(isTerminalOrHonorScoringTile));
  const anyHonor = tiles.some(isHonorScoringTile);
  const anySeq = sequences.length > 0;
  if (!everyHasTermOrHonor || !anySeq || tiles.every(isTerminalOrHonorScoringTile)) {
    return 0;
  }
  if (allowHonor) return anyHonor ? 1 : 0;
  return anyHonor ? 0 : 1;
}

export const fullFlushChecker: YakuChecker = {
  yaku: Yaku.FullFlush,
  matchCount({ tiles, shape }) {
    const suits = new Set(
      tiles
        .filter((tile) => shape.isSuited(tile))
        .map((tile) => shape.suitedGroup(tile))
        .filter((group): group is string => group !== null),
    );
    if (suits.size !== 1) return 0;
    return tiles.some(isHonorScoringTile) ? 0 : 1;
  },
};

export const halfFlushChecker: YakuChecker = {
  yaku: Yaku.HalfFlush,
  matchCount({ tiles, shape }) {
    const suits = new Set(
      tiles
        .filter((tile) => shape.isSuited(tile))
        .map((tile) => shape.suitedGroup(tile))
        .filter((group): group is string => group !== null),
    );
    if (suits.size !== 1) return 0;
    return tiles.some(isHonorScoringTile) ? 1 : 0;
  },
};

export const terminalSuitCheckers: readonly YakuChecker[] = [
  honroutouChecker,
  chantaChecker,
  junchanChecker,
  halfFlushChecker,
  fullFlushChecker,
];
