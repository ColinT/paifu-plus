import type { AgariHandView, AgariScoreRequest, KyokuState, SeatIndex } from '@paifu/riichi-core';
import { buildWinMatchContext, roundWind, seatWind } from '@paifu/riichi-core';

function ronLoserSeatOrThrow(state: KyokuState): SeatIndex {
  const seat = state.lastDiscard?.seat;
  if (seat === undefined) {
    throw new Error('ron win requires lastDiscard on kyoku state');
  }
  return seat;
}

export function buildAgariHandView(request: AgariScoreRequest): AgariHandView {
  const { state, winner, isTsumo, winningTile } = request;
  const player = state.players[winner];
  const match = isTsumo
    ? buildWinMatchContext(state, winner, winningTile, { kind: 'tsumo' })
    : buildWinMatchContext(state, winner, winningTile, {
        kind: 'ron',
        loser: ronLoserSeatOrThrow(state),
      });

  return {
    kyoku: state,
    winner,
    tileCatalog: state.tileCatalog,
    concealed: player.concealed.slice(),
    melds: player.melds.map((meld) => ({
      type: meld.kind,
      tiles: [...meld.tiles],
    })),
    winningTile,
    isTsumo,
    seatWind: seatWind(state.dealerSeat, winner),
    roundWind: roundWind(state.round),
    riichi: player.riichi,
    ippatsu: player.ippatsu,
    match,
  };
}