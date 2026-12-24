import type { HandEndWinReveal } from '@paifu/game-protocol';
import type { KyokuState, OriginalSeat } from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from './draw-discard-ruleset.js';
import { getDrawDiscardSnapshotMeldForViewer } from './draw-discard-snapshot-meld.js';

function getHandEndWinRevealForSeat(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winningTileId: KyokuState['players'][OriginalSeat]['concealedTileIds'][number],
  isWinningTileFromDraw: boolean,
): HandEndWinReveal {
  const player = kyoku.players[winnerOriginalSeat];
  return {
    originalSeat: winnerOriginalSeat,
    concealedTileIds: [...player.concealedTileIds],
    melds: player.melds.map((meld) =>
      getDrawDiscardSnapshotMeldForViewer(
        drawDiscardDemoRuleset.tileset.catalog,
        meld,
        winnerOriginalSeat,
        winnerOriginalSeat,
      ),
    ),
    winningTileId,
    isWinningTileFromDraw,
  };
}

export function getHandEndWinRevealsForTsumo(
  kyoku: KyokuState,
  winner: OriginalSeat,
  winningTileId: KyokuState['players'][OriginalSeat]['concealedTileIds'][number],
): readonly HandEndWinReveal[] {
  return [getHandEndWinRevealForSeat(kyoku, winner, winningTileId, true)];
}

export function getHandEndWinRevealsForRon(
  kyoku: KyokuState,
  primaryWinner: OriginalSeat,
  winningTileId: KyokuState['players'][OriginalSeat]['concealedTileIds'][number],
  additionalWinners: readonly OriginalSeat[],
): readonly HandEndWinReveal[] {
  const reveals: HandEndWinReveal[] = [
    getHandEndWinRevealForSeat(kyoku, primaryWinner, winningTileId, false),
  ];
  for (const extraWinner of additionalWinners) {
    reveals.push(getHandEndWinRevealForSeat(kyoku, extraWinner, winningTileId, false));
  }
  return reveals;
}
