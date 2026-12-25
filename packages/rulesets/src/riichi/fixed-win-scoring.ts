import { type HandEndYakuLine } from '@paifu/game-protocol';
import type { PlayerState } from '@paifu/riichi-core';
import type { AgariYakuWinCompletion } from './agari/agari-yaku-context.js';
import { getAgariYakuLines } from './yaku/get-agari-yaku-lines.js';

/** @deprecated Demo constants removed — use {@link getBestWinningAgariOutcome}. */
export function getDemoWinYakuLines(
  player: PlayerState,
  winCompletion: AgariYakuWinCompletion,
): readonly HandEndYakuLine[] {
  return getAgariYakuLines(player, winCompletion);
}
