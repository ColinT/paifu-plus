import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { HandTile } from '../agari/hand-tile.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { getYakuLinesAfterExclusions } from './get-yaku-lines-after-exclusions.js';
import { getAgariHandTiles, type AgariYakuContext } from './agari-yaku-context.js';
import type { AgariYakuDefinition } from './agari-yaku-definition.js';
import { getHanForAgariYakuDefinition } from './get-han-for-agari-yaku-definition.js';

function appendDefinitionLineIf(
  lines: HandEndYakuLine[],
  definition: AgariYakuDefinition,
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
  handTiles: readonly HandTile[],
): void {
  if (!definition.checker(handTiles, ruleset, context)) {
    return;
  }
  lines.push({
    yaku: definition.yaku,
    han: getHanForAgariYakuDefinition(definition, context),
  });
}

/** Runs every ruleset yaku checker against the winning hand tiles (not tied to agari interpretation kind). */
export function getYakuLinesForAgariHand(
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): readonly HandEndYakuLine[] {
  const handTiles = getAgariHandTiles(context);
  const lines: HandEndYakuLine[] = [];
  let allSimplesDefinition: AgariYakuDefinition | null = null;
  for (const definition of ruleset.agariYakuDefinitions) {
    if (definition.yaku === Yaku.AllSimples) {
      allSimplesDefinition = definition;
      continue;
    }
    appendDefinitionLineIf(lines, definition, ruleset, context, handTiles);
  }
  if (lines.length === 0 && allSimplesDefinition !== null) {
    appendDefinitionLineIf(lines, allSimplesDefinition, ruleset, context, handTiles);
  }
  return getYakuLinesAfterExclusions(lines);
}