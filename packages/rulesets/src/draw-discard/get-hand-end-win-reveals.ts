import type { HandEndWinReveal } from '@paifu/game-protocol';
import type { KyokuState, OriginalSeat, PlayerOpenMeld, TileId } from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from './draw-discard-ruleset.js';
import { getDrawDiscardSnapshotMeldForViewer } from './draw-discard-snapshot-meld.js';

function isWinningTileShownInOpenMelds(
  melds: readonly PlayerOpenMeld[],
  winningTileId: TileId,
): boolean {
  for (const meld of melds) {
    for (const tile of meld.tiles) {
      if (tile.tileId === winningTileId) {
        return true;
      }
    }
  }
  return false;
}

function getConcealedTileIdsForHandEndWinReveal(
  concealedTileIds: readonly TileId[],
  melds: readonly PlayerOpenMeld[],
  winningTileId: TileId,
  isWinningTileFromDraw: boolean,
): readonly TileId[] {
  const concealed = [...concealedTileIds];
  if (isWinningTileFromDraw) {
    return concealed;
  }
  if (concealed.includes(winningTileId) || isWinningTileShownInOpenMelds(melds, winningTileId)) {
    return concealed;
  }
  return [...concealed, winningTileId];
}

function getHandEndWinRevealForSeat(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winningTileId: KyokuState['players'][OriginalSeat]['concealedTileIds'][number],
  isWinningTileFromDraw: boolean,
): HandEndWinReveal {
  const player = kyoku.players[winnerOriginalSeat];
  return {
    originalSeat: winnerOriginalSeat,
    concealedTileIds: getConcealedTileIdsForHandEndWinReveal(
      player.concealedTileIds,
      player.melds,
      winningTileId,
      isWinningTileFromDraw,
    ),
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
