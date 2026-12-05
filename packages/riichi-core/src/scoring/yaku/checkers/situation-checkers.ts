import type { YakuLine } from '../../types.js';
import type { YakuCheckContext } from '../context.js';
import type { YakuChecker } from '../yaku-checker.js';

export class RiichiSituationChecker implements YakuChecker {
  detect({ win, menzen }: YakuCheckContext): readonly YakuLine[] {
    const lines: YakuLine[] = [];
    if (win.riichi && !win.doubleRiichi) lines.push({ name: '立直', han: 1 });
    if (win.doubleRiichi) lines.push({ name: 'ダブル立直', han: 2 });
    if (win.ippatsu) lines.push({ name: '一発', han: 1 });
    if (menzen && win.isTsumo) lines.push({ name: '門前清自摸和', han: 1 });
    if (win.haitei) lines.push({ name: win.isTsumo ? '海底摸月' : '河底撈魚', han: 1 });
    if (win.houtei && !win.isTsumo) lines.push({ name: '河底撈魚', han: 1 });
    if (win.rinshan) lines.push({ name: '嶺上開花', han: 1 });
    if (win.chankan) lines.push({ name: '槍槓', han: 1 });
    return lines;
  }
}

export const situationCheckers: readonly YakuChecker[] = [new RiichiSituationChecker()];
