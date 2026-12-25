import { PlayerRiichiDeclaration } from '@paifu/game-protocol';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isRiichiYaku(
  _interpretation: AgariInterpretation,
  _ruleset: MatchRuleset,
  context: AgariYakuContext,
): boolean {
  return context.player.riichiDeclaration === PlayerRiichiDeclaration.Riichi;
}
