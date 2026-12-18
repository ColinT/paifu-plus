import type { HandEndYakuLine } from '@paifu/game-protocol';
import type { AgariYakuContext } from './agari-yaku-context.js';

export type AgariYakuChecker = (context: AgariYakuContext) => HandEndYakuLine | null;
