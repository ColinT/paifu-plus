import { PlayerRiichiDeclaration } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isOpenRiichiYaku(
  _interpretation: AgariInterpretation,
  _ruleset: MatchRuleset,
  context: AgariYakuContext,
): boolean {
  const declaration = context.player.riichiDeclaration;
  return (
    declaration === PlayerRiichiDeclaration.OpenRiichi ||
    declaration === PlayerRiichiDeclaration.DoubleOpenRiichi
  );
}
