import { isHonor, isTerminal } from '../../hand.js';
import { SetKind } from '../../set-kind.js';
import type { YakuLine } from '../../types.js';
import { GREEN_TILE_SET } from '../constants.js';
import type { YakuCheckContext } from '../context.js';
import { dragonTripletCount, isChuurenPoutou, windTripletCount } from '../patterns.js';
import type { YakuChecker } from '../yaku-checker.js';

function yakumanLine(name: string): YakuLine {
  return { name, han: 13 };
}

export class SuuankouChecker implements YakuChecker {
  detect({ triplets }: YakuCheckContext): readonly YakuLine[] {
    const concealed = triplets.filter((triplet) => !triplet.open);
    if (triplets.length === 4 && concealed.length === 4) return [yakumanLine('四暗刻')];
    return [];
  }
}

export class DaisangenChecker implements YakuChecker {
  detect(context: YakuCheckContext): readonly YakuLine[] {
    if (dragonTripletCount(context.triplets) === 3) return [yakumanLine('大三元')];
    return [];
  }
}

export class SuushihouChecker implements YakuChecker {
  detect({ parsed, triplets }: YakuCheckContext): readonly YakuLine[] {
    const winds = windTripletCount(triplets);
    const windPair = parsed.pair >= 27 && parsed.pair <= 30;
    if (winds === 4) return [yakumanLine('大四喜')];
    if (winds === 3 && windPair) return [yakumanLine('小四喜')];
    return [];
  }
}

export class TsuuiisouChecker implements YakuChecker {
  detect({ tiles }: YakuCheckContext): readonly YakuLine[] {
    if (tiles.every(isHonor)) return [yakumanLine('字一色')];
    return [];
  }
}

export class ChinroutouChecker implements YakuChecker {
  detect({ tiles }: YakuCheckContext): readonly YakuLine[] {
    if (tiles.every((tile) => !isHonor(tile) && isTerminal(tile))) return [yakumanLine('清老頭')];
    return [];
  }
}

export class RyuuiisouChecker implements YakuChecker {
  detect({ tiles }: YakuCheckContext): readonly YakuLine[] {
    if (tiles.every((tile) => GREEN_TILE_SET.has(tile))) return [yakumanLine('緑一色')];
    return [];
  }
}

export class ChuurenPoutouChecker implements YakuChecker {
  detect({ parsed, tiles, menzen }: YakuCheckContext): readonly YakuLine[] {
    if (menzen && isChuurenPoutou(parsed, tiles)) return [yakumanLine('九蓮宝燈')];
    return [];
  }
}

export class SuukantsuChecker implements YakuChecker {
  detect({ parsed }: YakuCheckContext): readonly YakuLine[] {
    if (parsed.sets.filter((set) => set.kind === SetKind.Kan).length === 4) {
      return [yakumanLine('四槓子')];
    }
    return [];
  }
}

export const yakumanCheckers: readonly YakuChecker[] = [
  new SuuankouChecker(),
  new DaisangenChecker(),
  new SuushihouChecker(),
  new TsuuiisouChecker(),
  new ChinroutouChecker(),
  new RyuuiisouChecker(),
  new ChuurenPoutouChecker(),
  new SuukantsuChecker(),
];
