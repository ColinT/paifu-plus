import type { YakuLine } from '../../types.js';
import { Yaku } from '@paifu/game-protocol';
import type { YakuCheckContext } from '../context.js';
import type { YakuChecker } from '../yaku-checker.js';

export class RiichiSituationChecker implements YakuChecker {
  detect({ win, menzen }: YakuCheckContext): readonly YakuLine[] {
    const lines: YakuLine[] = [];
    if (win.riichi && !win.doubleRiichi) lines.push({ yaku: Yaku.Riichi, han: 1 });
    if (win.doubleRiichi) lines.push({ yaku: Yaku.DoubleRiichi, han: 2 });
    if (win.ippatsu) lines.push({ yaku: Yaku.Ippatsu, han: 1 });
    if (menzen && win.isTsumo) lines.push({ yaku: Yaku.ClosedTsumo, han: 1 });
    if (win.haitei) lines.push({ yaku: win.isTsumo ? Yaku.Haitei : Yaku.Houtei, han: 1 });
    if (win.houtei && !win.isTsumo) lines.push({ yaku: Yaku.Houtei, han: 1 });
    if (win.rinshan) lines.push({ yaku: Yaku.Rinshan, han: 1 });
    if (win.chankan) lines.push({ yaku: Yaku.Chankan, han: 1 });
    return lines;
  }
}

export const situationCheckers: readonly YakuChecker[] = [new RiichiSituationChecker()];
