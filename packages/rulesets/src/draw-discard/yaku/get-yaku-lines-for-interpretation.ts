import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getYakuLinesAfterExclusions } from './get-yaku-lines-after-exclusions.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import type { AgariYakuDefinition } from './agari-yaku-definition.js';
import { getHanForAgariYakuDefinition } from './get-han-for-agari-yaku-definition.js';
function isAgariYakuDefinitionMet(
  definition: AgariYakuDefinition,
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): boolean {
  if (definition.yaku === Yaku.ClosedTsumo) {
    return context.isTsumo && definition.checker(interpretation);
  }
  return definition.checker(interpretation);
}

function appendDefinitionLineIf(
  lines: HandEndYakuLine[],
  definition: AgariYakuDefinition,
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): void {
  if (!isAgariYakuDefinitionMet(definition, context, interpretation)) {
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
): readonly HandEndYakuLine[] {
  const lines: HandEndYakuLine[] = [];
  let allSimplesDefinition: AgariYakuDefinition | null = null;
  for (const definition of agariYakuDefinitions) {
    if (definition.yaku === Yaku.AllSimples) {
      allSimplesDefinition = definition;
      continue;
    }
    appendDefinitionLineIf(lines, definition, context, interpretation);
  }
  if (lines.length === 0 && allSimplesDefinition !== null) {
    appendDefinitionLineIf(lines, allSimplesDefinition, context, interpretation);
  }
  return getYakuLinesAfterExclusions(lines, interpretation.kind);
}
