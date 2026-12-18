import type { HandEndYakuLine } from '@paifu/game-protocol';
import type { PlayerState, TileId } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';
import type { AgariYakuChecker } from './agari-yaku-checker.js';
import { createAgariYakuContext } from './agari-yaku-context.js';
import { checkAllSimplesYaku } from './check-all-simples-yaku.js';
import { checkChantaYaku } from './check-chanta-yaku.js';
import { checkClosedTsumoYaku } from './check-closed-tsumo-yaku.js';
import { checkJunchanYaku } from './check-junchan-yaku.js';
import { checkSevenPairsYaku } from './check-seven-pairs-yaku.js';

const PRIMARY_AGARI_YAKU_CHECKERS: readonly AgariYakuChecker[] = [
  checkSevenPairsYaku,
  checkJunchanYaku,
  checkChantaYaku,
  checkClosedTsumoYaku,
];

function collectYakuFromCheckers(
  context: ReturnType<typeof createAgariYakuContext>,
  checkers: readonly AgariYakuChecker[],
): HandEndYakuLine[] {
  const lines: HandEndYakuLine[] = [];
  for (const checker of checkers) {
    const line = checker(context);
    if (line !== null) {
      lines.push(line);
    }
  }
  return lines;
}

export function getAgariYakuLines(
  player: PlayerState,
  options: {
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
    readonly chiitoitsuMode: ChiitoitsuModeId;
  },
): readonly HandEndYakuLine[] {
  const context = createAgariYakuContext(player, options);
  const lines = collectYakuFromCheckers(context, PRIMARY_AGARI_YAKU_CHECKERS);
  if (lines.length === 0) {
    const tanyao = checkAllSimplesYaku(context);
    if (tanyao !== null) {
      lines.push(tanyao);
    }
  }
  return lines;
}
