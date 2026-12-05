import { HONOR, isHonor, isTerminalOrHonor, suitOf } from '../../hand.js';
import { SetKind } from '../../set-kind.js';
import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';

export const honroutouChecker: YakuChecker = {
  yaku: Yaku.AllTerminalsAndHonors,
  matchCount({ tiles, triplets }) {
    return tiles.every(isTerminalOrHonor) && triplets.length === 4 ? 1 : 0;
  },
};

export const chantaChecker: YakuChecker = {
  yaku: Yaku.Chanta,
  matchCount(context) {
    const { parsed, sequences, tiles } = context;
    const groups: number[][] = [[parsed.pair]];
    for (const set of parsed.sets) {
      groups.push(
        set.kind === SetKind.Sequence ? [set.start, set.start + 1, set.start + 2] : [set.start],
      );
    }
    const everyHasTermOrHonor = groups.every((group) => group.some(isTerminalOrHonor));
    const anyHonor = tiles.some(isHonor);
    const anySeq = sequences.length > 0;
    if (!everyHasTermOrHonor || !anySeq || tiles.every(isTerminalOrHonor) || !anyHonor) return 0;
    return 1;
  },
};

export const junchanChecker: YakuChecker = {
  yaku: Yaku.Junchan,
  matchCount(context) {
    const { parsed, sequences, tiles } = context;
    const groups: number[][] = [[parsed.pair]];
    for (const set of parsed.sets) {
      groups.push(
        set.kind === SetKind.Sequence ? [set.start, set.start + 1, set.start + 2] : [set.start],
      );
    }
    const everyHasTermOrHonor = groups.every((group) => group.some(isTerminalOrHonor));
    const anyHonor = tiles.some(isHonor);
    const anySeq = sequences.length > 0;
    if (!everyHasTermOrHonor || !anySeq || tiles.every(isTerminalOrHonor) || anyHonor) return 0;
    return 1;
  },
};

export const fullFlushChecker: YakuChecker = {
  yaku: Yaku.FullFlush,
  matchCount({ tiles }) {
    const suits = new Set(tiles.filter((tile) => tile < HONOR).map(suitOf));
    if (suits.size !== 1) return 0;
    return tiles.some(isHonor) ? 0 : 1;
  },
};

export const halfFlushChecker: YakuChecker = {
  yaku: Yaku.HalfFlush,
  matchCount({ tiles }) {
    const suits = new Set(tiles.filter((tile) => tile < HONOR).map(suitOf));
    if (suits.size !== 1) return 0;
    return tiles.some(isHonor) ? 1 : 0;
  },
};

export const terminalSuitCheckers: readonly YakuChecker[] = [
  honroutouChecker,
  chantaChecker,
  junchanChecker,
  halfFlushChecker,
  fullFlushChecker,
];
