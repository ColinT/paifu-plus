import { isTerminalOrHonor } from '../../hand.js';
import type { YakuLine } from '../../types.js';
import { YakuName } from '../../yaku-names.js';
import type { YakuCheckContext } from '../context.js';
import type { YakuChecker } from '../yaku-checker.js';

export class TanyaoChecker implements YakuChecker {
  detect({ tiles, open, win }: YakuCheckContext): readonly YakuLine[] {
    if (!tiles.every((tile) => !isTerminalOrHonor(tile))) return [];
    if (open && win.rules.kuitan === false) return [];
    return [{ name: YakuName.AllSimples, han: 1 }];
  }
}
