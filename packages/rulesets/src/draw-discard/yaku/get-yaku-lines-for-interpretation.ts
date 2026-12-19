import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { getYakuLinesAfterExclusions } from './get-yaku-lines-after-exclusions.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import type { AgariYakuDefinition } from './agari-yaku-definition.js';
import { getHanForAgariYakuDefinition } from './get-han-for-agari-yaku-definition.js';

function appendDefinitionLineIf(
  lines: HandEndYakuLine[],
  definition: AgariYakuDefinition,
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): void {
  if (!definition.checker(interpretation, ruleset, context)) {
    return;
  }
  lines.push({
    yaku: definition.yaku,
    han: getHanForAgariYakuDefinition(definition, context),
  });
}

export function getYakuLinesForInterpretation(
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
  interpretation: AgariInterpretation,
): readonly HandEndYakuLine[] {
  const lines: HandEndYakuLine[] = [];
  let allSimplesDefinition: AgariYakuDefinition | null = null;
  for (const definition of ruleset.agariYakuDefinitions) {
    if (definition.yaku === Yaku.AllSimples) {
      allSimplesDefinition = definition;
      continue;
    }
    appendDefinitionLineIf(lines, definition, ruleset, context, interpretation);
  }
  if (lines.length === 0 && allSimplesDefinition !== null) {
    appendDefinitionLineIf(lines, allSimplesDefinition, ruleset, context, interpretation);
  }
  return getYakuLinesAfterExclusions(lines, interpretation.kind);
}
