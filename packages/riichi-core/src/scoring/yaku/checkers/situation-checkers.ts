import type { YakuLine } from '../../types.js';
import { YakuName } from '../../yaku-names.js';
import type { YakuCheckContext } from '../context.js';
import type { YakuChecker } from '../yaku-checker.js';

export class RiichiSituationChecker implements YakuChecker {
  detect({ win, menzen }: YakuCheckContext): readonly YakuLine[] {
    const lines: YakuLine[] = [];
    if (win.riichi && !win.doubleRiichi) lines.push({ name: YakuName.Riichi, han: 1 });
    if (win.doubleRiichi) lines.push({ name: YakuName.DoubleRiichi, han: 2 });
    if (win.ippatsu) lines.push({ name: YakuName.Ippatsu, han: 1 });
    if (menzen && win.isTsumo) lines.push({ name: YakuName.ClosedTsumo, han: 1 });
    if (win.haitei) lines.push({ name: win.isTsumo ? YakuName.Haitei : YakuName.Houtei, han: 1 });
    if (win.houtei && !win.isTsumo) lines.push({ name: YakuName.Houtei, han: 1 });
    if (win.rinshan) lines.push({ name: YakuName.Rinshan, han: 1 });
    if (win.chankan) lines.push({ name: YakuName.Chankan, han: 1 });
    return lines;
  }
}

export const situationCheckers: readonly YakuChecker[] = [new RiichiSituationChecker()];
