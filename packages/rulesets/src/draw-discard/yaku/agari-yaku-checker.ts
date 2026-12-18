import type { HandEndYakuLine } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export type AgariYakuCheckerForKind<Kind extends AgariInterpretationKind> = (
  context: AgariYakuContext,
  interpretation: Extract<AgariInterpretation, { kind: Kind }>,
) => HandEndYakuLine | null;

export type AgariYakuCheckerAnyKind = (
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
) => HandEndYakuLine | null;
