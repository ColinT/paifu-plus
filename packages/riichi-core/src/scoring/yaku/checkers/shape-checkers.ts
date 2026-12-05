import { defaultChiitoitsuMode, isChiitoitsu } from '../../chiitoitsu.js';
import { WaitType } from '../../wait-type.js';
import { DRAGON_TILES } from '../constants.js';
import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';

const DRAGONS = DRAGON_TILES as readonly number[];

export const pinfuChecker: YakuChecker = {
  yaku: Yaku.Pinfu,
  matchCount({ parsed, sequences, menzen, win }) {
    if (!menzen || sequences.length !== 4 || parsed.waitType !== WaitType.Ryanmen) return 0;
    const pairYakuhai =
      DRAGONS.includes(parsed.pair) ||
      parsed.pair === win.roundWind ||
      parsed.pair === win.seatWind;
    return pairYakuhai ? 0 : 1;
  },
};

export const ryanpeikouChecker: YakuChecker = {
  yaku: Yaku.Ryanpeikou,
  matchCount({ sequences, menzen }) {
    if (!menzen) return 0;
    const seqCounts = new Map<number, number>();
    for (const seq of sequences) {
      seqCounts.set(seq.start, (seqCounts.get(seq.start) ?? 0) + 1);
    }
    const pairsOfSeq = [...seqCounts.values()].filter((count) => count >= 2).length;
    return pairsOfSeq === 2 ? 1 : 0;
  },
};

export const iipeikouChecker: YakuChecker = {
  yaku: Yaku.Iipeikou,
  matchCount({ sequences, menzen }) {
    if (!menzen) return 0;
    const seqCounts = new Map<number, number>();
    for (const seq of sequences) {
      seqCounts.set(seq.start, (seqCounts.get(seq.start) ?? 0) + 1);
    }
    const pairsOfSeq = [...seqCounts.values()].filter((count) => count >= 2).length;
    return pairsOfSeq === 1 ? 1 : 0;
  },
};

export const toitoiChecker: YakuChecker = {
  yaku: Yaku.AllTriplets,
  matchCount({ triplets }) {
    return triplets.length === 4 ? 1 : 0;
  },
};

export const sevenPairsChecker: YakuChecker = {
  yaku: Yaku.SevenPairs,
  matchCount({ tiles, win }) {
    if (win.melds.length > 0) return 0;
    const tileCounts = new Array(34).fill(0);
    for (const tileIndex of tiles) tileCounts[tileIndex]++;
    const mode = win.rules.chiitoitsuMode ?? defaultChiitoitsuMode();
    return isChiitoitsu(tileCounts, mode) ? 1 : 0;
  },
};

export const shapeCheckers: readonly YakuChecker[] = [
  pinfuChecker,
  ryanpeikouChecker,
  iipeikouChecker,
  toitoiChecker,
  sevenPairsChecker,
];
