import {
  isHonorScoringTile,
  isSuitedScoringTile,
  isTerminalOrHonorScoringTile,
  isTerminalScoringTile,
  sequenceTilesFromAnchor,
  suitedSuitOf,
} from '../../scoring-tile.js';
import { SetKind } from '../../set-kind.js';
import { Yaku } from '@paifu/game-protocol';
import type { FullSet } from '../../types.js';
import type { ScoringTile } from '../../scoring-tile.js';
import type { YakuChecker } from '../yaku-checker.js';

function tilesInSet(set: FullSet): ScoringTile[] {
  if (set.kind === SetKind.Sequence) {
    const sequence = sequenceTilesFromAnchor(set.anchor);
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
    const { parsed, sequences, tiles } = context;
    const groups: ScoringTile[][] = [[parsed.pair]];
    for (const set of parsed.sets) groups.push(tilesInSet(set));
    const everyHasTermOrHonor = groups.every((group) => group.some(isTerminalOrHonorScoringTile));
    const anyHonor = tiles.some(isHonorScoringTile);
    const anySeq = sequences.length > 0;
    if (!everyHasTermOrHonor || !anySeq || tiles.every(isTerminalOrHonorScoringTile) || !anyHonor) {
      return 0;
    }
    return 1;
  },
};

export const junchanChecker: YakuChecker = {
  yaku: Yaku.Junchan,
  matchCount(context) {
    const { parsed, sequences, tiles } = context;
    const groups: ScoringTile[][] = [[parsed.pair]];
    for (const set of parsed.sets) groups.push(tilesInSet(set));
    const everyHasTermOrHonor = groups.every((group) => group.some(isTerminalOrHonorScoringTile));
    const anyHonor = tiles.some(isHonorScoringTile);
    const anySeq = sequences.length > 0;
    if (!everyHasTermOrHonor || !anySeq || tiles.every(isTerminalOrHonorScoringTile) || anyHonor) {
      return 0;
    }
    return 1;
  },
};

export const fullFlushChecker: YakuChecker = {
  yaku: Yaku.FullFlush,
  matchCount({ tiles }) {
    const suits = new Set(tiles.filter(isSuitedScoringTile).map((tile) => suitedSuitOf(tile)));
    if (suits.size !== 1) return 0;
    return tiles.some(isHonorScoringTile) ? 0 : 1;
  },
};

export const halfFlushChecker: YakuChecker = {
  yaku: Yaku.HalfFlush,
  matchCount({ tiles }) {
    const suits = new Set(tiles.filter(isSuitedScoringTile).map((tile) => suitedSuitOf(tile)));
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
