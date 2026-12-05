import { WaitType } from '../../wait-type.js';
import { DRAGON_TILES } from '../constants.js';
import type { YakuCheckContext } from '../context.js';
import type { YakuChecker } from '../yaku-checker.js';
import type { YakuLine } from '../../types.js';

const DRAGONS = DRAGON_TILES as readonly number[];

export class PinfuChecker implements YakuChecker {
  detect({ parsed, sequences, menzen, win }: YakuCheckContext): readonly YakuLine[] {
    if (!menzen || sequences.length !== 4 || parsed.waitType !== WaitType.Ryanmen) return [];
    const pairYakuhai =
      DRAGONS.includes(parsed.pair) ||
      parsed.pair === win.roundWind ||
      parsed.pair === win.seatWind;
    if (pairYakuhai) return [];
    return [{ name: '平和', han: 1 }];
  }
}

export class PeikouChecker implements YakuChecker {
  detect({ sequences, menzen }: YakuCheckContext): readonly YakuLine[] {
    if (!menzen) return [];
    const seqCounts = new Map<number, number>();
    for (const seq of sequences) {
      seqCounts.set(seq.start, (seqCounts.get(seq.start) ?? 0) + 1);
    }
    const pairsOfSeq = [...seqCounts.values()].filter((count) => count >= 2).length;
    if (pairsOfSeq === 2) return [{ name: '二盃口', han: 3 }];
    if (pairsOfSeq === 1) return [{ name: '一盃口', han: 1 }];
    return [];
  }
}

export class ToitoiChecker implements YakuChecker {
  detect({ triplets }: YakuCheckContext): readonly YakuLine[] {
    if (triplets.length === 4) return [{ name: '対々和', han: 2 }];
    return [];
  }
}

export const shapeCheckers: readonly YakuChecker[] = [
  new PinfuChecker(),
  new PeikouChecker(),
  new ToitoiChecker(),
];
