import { DRAGON_TILES } from '../constants.js';
import type { YakuCheckContext } from '../context.js';
import type { YakuChecker } from '../yaku-checker.js';
import type { YakuLine } from '../../types.js';
import { YakuName } from '../../yaku-names.js';

const DRAGONS = DRAGON_TILES as readonly number[];

export class YakuhaiChecker implements YakuChecker {
  detect({ triplets, win }: YakuCheckContext): readonly YakuLine[] {
    const lines: YakuLine[] = [];
    for (const triplet of triplets) {
      if (DRAGONS.includes(triplet.start)) lines.push({ name: YakuName.DragonTriplet, han: 1 });
      else if (triplet.start === win.roundWind)
        lines.push({ name: YakuName.PrevalentWind, han: 1 });
      if (triplet.start === win.seatWind && triplet.start >= 27) {
        lines.push({ name: YakuName.SeatWind, han: 1 });
      }
    }
    return lines;
  }
}

export const honorCheckers: readonly YakuChecker[] = [new YakuhaiChecker()];
