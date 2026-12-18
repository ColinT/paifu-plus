import type { HandEndYakuLine } from '@paifu/game-protocol';
import type { KyokuState, OriginalSeat, PlayerState, TileId } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';
import { getAgariInterpretations } from '../agari/get-agari-interpretations.js';
import { drawDiscardDemoRuleset } from '../draw-discard-ruleset.js';
import {
  createAgariYakuContext,
  createAgariYakuContextFromKyoku,
  type AgariWinParams,
} from './agari-yaku-context.js';
import { getYakuLinesForInterpretation } from './get-yaku-lines-for-interpretation.js';

/** Best-interpretation yaku only — use {@link selectBestWinningAgariOutcome} for full scoring. */
export function getAgariYakuLinesForKyoku(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winParams: AgariWinParams,
): readonly HandEndYakuLine[] {
  const context = createAgariYakuContextFromKyoku(kyoku, winnerOriginalSeat, winParams);
  const interpretations = getAgariInterpretations(
    context.player,
    context.extraWinningTileId,
    context.chiitoitsuMode,
  );
  if (interpretations.length === 0) {
    return [];
  }
  return getYakuLinesForInterpretation(
    drawDiscardDemoRuleset.agariYakuDefinitions,
    context,
    interpretations[0]!,
  );
}

/** @deprecated Prefer {@link getAgariYakuLinesForKyoku} or scoring helpers. */
export function getAgariYakuLines(
  player: PlayerState,
  options: {
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
    readonly chiitoitsuMode: ChiitoitsuModeId;
  },
): readonly HandEndYakuLine[] {
  const context = createAgariYakuContext(player, options);
  const interpretations = getAgariInterpretations(
    player,
    context.extraWinningTileId,
    options.chiitoitsuMode,
  );
  if (interpretations.length === 0) {
    return [];
  }
  return getYakuLinesForInterpretation(
    drawDiscardDemoRuleset.agariYakuDefinitions,
    context,
    interpretations[0]!,
  );
}
