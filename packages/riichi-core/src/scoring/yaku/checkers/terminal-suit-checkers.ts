import { HONOR, isHonor, isTerminalOrHonor, suitOf } from '../../hand.js';
import { SetKind } from '../../set-kind.js';
import type { YakuLine } from '../../types.js';
import { Yaku } from '@paifu/game-protocol';
import type { YakuCheckContext } from '../context.js';
import type { YakuChecker } from '../yaku-checker.js';

export class HonroutouChecker implements YakuChecker {
  detect({ tiles, triplets }: YakuCheckContext): readonly YakuLine[] {
    if (tiles.every(isTerminalOrHonor) && triplets.length === 4) {
      return [{ yaku: Yaku.AllTerminalsAndHonors, han: 2 }];
    }
    return [];
  }
}

export class ChantaChecker implements YakuChecker {
  detect({ parsed, sequences, tiles, open }: YakuCheckContext): readonly YakuLine[] {
    const groups: number[][] = [[parsed.pair]];
    for (const set of parsed.sets) {
      groups.push(
        set.kind === SetKind.Sequence ? [set.start, set.start + 1, set.start + 2] : [set.start],
      );
    }
    const everyHasTermOrHonor = groups.every((group) => group.some(isTerminalOrHonor));
    const anyHonor = tiles.some(isHonor);
    const anySeq = sequences.length > 0;
    if (!everyHasTermOrHonor || !anySeq || tiles.every(isTerminalOrHonor)) return [];
    if (anyHonor) return [{ yaku: Yaku.Chanta, han: open ? 1 : 2 }];
    return [{ yaku: Yaku.Junchan, han: open ? 2 : 3 }];
  }
}

export class FlushChecker implements YakuChecker {
  detect({ tiles, open }: YakuCheckContext): readonly YakuLine[] {
    const suits = new Set(tiles.filter((tile) => tile < HONOR).map(suitOf));
    if (suits.size !== 1) return [];
    const hasHonor = tiles.some(isHonor);
    if (!hasHonor) return [{ yaku: Yaku.FullFlush, han: open ? 5 : 6 }];
    return [{ yaku: Yaku.HalfFlush, han: open ? 2 : 3 }];
  }
}

export const terminalSuitCheckers: readonly YakuChecker[] = [
  new HonroutouChecker(),
  new ChantaChecker(),
  new FlushChecker(),
];
