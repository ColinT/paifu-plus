import type { HandEndYakuLine } from '@paifu/game-protocol';
import type { KyokuState, OriginalSeat, PlayerState, TileId } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';
import { drawDiscardDemoRuleset, type DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import {
  createAgariYakuContext,
  createAgariYakuContextFromKyoku,
  type AgariWinParams,
} from './agari-yaku-context.js';
import { getAgariInterpretations } from '../agari/get-agari-interpretations.js';
import {
  getYakuLinesForBestScoredAgariInterpretation,
  getYakuLinesForHighestHanAgariInterpretation,
} from './get-yaku-lines-for-best-agari-interpretation.js';

/**
 * Yaku from the winning interpretation (max payment), including dora on the best shape.
 * Not {@link getAgariInterpretations}[0] — order is kokushi → chiitoitsu → standard decompositions.
 */
export function getAgariYakuLinesForKyoku(
  ruleset: DrawDiscardRuleset,
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winParams: AgariWinParams,
  loser: OriginalSeat | null,
): readonly HandEndYakuLine[] {
  return getYakuLinesForBestScoredAgariInterpretation(
    ruleset,
    kyoku,
    winnerOriginalSeat,
    winParams,
    loser,
  );
}

/**
 * @deprecated Prefer {@link getAgariYakuLinesForKyoku} (full score) or scoring helpers.
 * Picks the interpretation with the highest yaku-line han only (no fu/dora/payments).
 */
export function getAgariYakuLines(
  player: PlayerState,
  options: {
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
    readonly chiitoitsuMode: ChiitoitsuModeId;
  },
  ruleset: DrawDiscardRuleset = drawDiscardDemoRuleset,
): readonly HandEndYakuLine[] {
  const context = createAgariYakuContext(player, options);
  const interpretations = getAgariInterpretations(
    context.player,
    { isTsumo: context.isTsumo, winningTileId: context.winningTileId },
    context.chiitoitsuMode,
  );
  if (interpretations.length === 0) {
    return [];
  }
  return getYakuLinesForHighestHanAgariInterpretation(ruleset, context, interpretations);
}
