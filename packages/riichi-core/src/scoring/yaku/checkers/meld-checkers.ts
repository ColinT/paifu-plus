import { SetKind } from '../../set-kind.js';
import type { YakuLine } from '../../types.js';
import { YakuName } from '../../yaku-names.js';
import type { YakuCheckContext } from '../context.js';
import {
  dragonTripletCount,
  hasIttsuu,
  hasSanshokuSequences,
  hasSanshokuTriplets,
} from '../patterns.js';
import type { YakuChecker } from '../yaku-checker.js';
import { DRAGON_TILES } from '../constants.js';

const DRAGONS = DRAGON_TILES as readonly number[];

export class SanshokuSequenceChecker implements YakuChecker {
  detect({ sequences, open }: YakuCheckContext): readonly YakuLine[] {
    if (!hasSanshokuSequences(sequences)) return [];
    return [{ name: YakuName.MixedTripleSequence, han: open ? 1 : 2 }];
  }
}

export class SanshokuTripletChecker implements YakuChecker {
  detect({ triplets }: YakuCheckContext): readonly YakuLine[] {
    if (!hasSanshokuTriplets(triplets)) return [];
    return [{ name: YakuName.TripleTriplets, han: 2 }];
  }
}

export class IttsuuChecker implements YakuChecker {
  detect({ sequences, open }: YakuCheckContext): readonly YakuLine[] {
    if (!hasIttsuu(sequences)) return [];
    return [{ name: YakuName.Straight, han: open ? 1 : 2 }];
  }
}

export class SanankouChecker implements YakuChecker {
  detect({ triplets }: YakuCheckContext): readonly YakuLine[] {
    if (triplets.filter((triplet) => !triplet.open).length === 3) {
      return [{ name: YakuName.ThreeConcealedTriplets, han: 2 }];
    }
    return [];
  }
}

export class SankantsuChecker implements YakuChecker {
  detect({ parsed }: YakuCheckContext): readonly YakuLine[] {
    if (parsed.sets.filter((set) => set.kind === SetKind.Kan).length === 3) {
      return [{ name: YakuName.ThreeQuads, han: 2 }];
    }
    return [];
  }
}

export class ShousangenChecker implements YakuChecker {
  detect({ parsed, triplets }: YakuCheckContext): readonly YakuLine[] {
    if (dragonTripletCount(triplets) === 2 && DRAGONS.includes(parsed.pair)) {
      return [{ name: YakuName.LittleThreeDragons, han: 2 }];
    }
    return [];
  }
}

export const meldPatternCheckers: readonly YakuChecker[] = [
  new SanshokuSequenceChecker(),
  new SanshokuTripletChecker(),
  new IttsuuChecker(),
  new SanankouChecker(),
  new SankantsuChecker(),
  new ShousangenChecker(),
];
