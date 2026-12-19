import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getYakuLinesAfterExclusions } from './get-yaku-lines-after-exclusions.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import type { DrawDiscardAgariScoringPolicy } from '../draw-discard-agari-scoring-policy.js';
import type { AgariYakuDefinition } from './agari-yaku-definition.js';
import { getHanForAgariYakuDefinition } from './get-han-for-agari-yaku-definition.js';

function isAgariYakuDefinitionMet(
  definition: AgariYakuDefinition,
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
  agariScoring: DrawDiscardAgariScoringPolicy,
): boolean {
  if (definition.yaku === Yaku.ClosedTsumo) {
    return context.isTsumo && definition.checker(interpretation, agariScoring);
  }
  return definition.checker(interpretation, agariScoring);
}

function appendDefinitionLineIf(
  lines: HandEndYakuLine[],
  definition: AgariYakuDefinition,
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
  agariScoring: DrawDiscardAgariScoringPolicy,
): void {
  if (!isAgariYakuDefinitionMet(definition, context, interpretation, agariScoring)) {
    return;
  }
  lines.push({
    yaku: definition.yaku,
    han: getHanForAgariYakuDefinition(definition, context),
  });
}

export function getYakuLinesForInterpretation(
  agariYakuDefinitions: readonly AgariYakuDefinition[],
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
  agariScoring: DrawDiscardAgariScoringPolicy,
): readonly HandEndYakuLine[] {
  const lines: HandEndYakuLine[] = [];
  let allSimplesDefinition: AgariYakuDefinition | null = null;
  for (const definition of agariYakuDefinitions) {
    if (definition.yaku === Yaku.AllSimples) {
      allSimplesDefinition = definition;
      continue;
    }
    appendDefinitionLineIf(lines, definition, context, interpretation, agariScoring);
  }
  if (lines.length === 0 && allSimplesDefinition !== null) {
    appendDefinitionLineIf(lines, allSimplesDefinition, context, interpretation, agariScoring);
  }
  return getYakuLinesAfterExclusions(lines, interpretation.kind);
}
