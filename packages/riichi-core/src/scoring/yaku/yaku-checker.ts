import type { YakuLine } from '../types.js';
import type { YakuCheckContext } from './context.js';

export interface YakuChecker {
  detect(context: YakuCheckContext): readonly YakuLine[];
}
