import type {
  AgariHandView,
  AgariScoreRequest,
  KyokuState,
  OriginalSeat,
  SeatIndex,
} from '@paifu/riichi-core';
import {
  buildWinMatchContext,
  latestDealEvent,
  originalSeatToSeatIndex,
  roundWind,
  seatWind,
} from '@paifu/riichi-core';

function ronLoserSeatOrThrow(state: KyokuState): SeatIndex {
  const seat = state.lastDiscard?.seat;
  if (seat === undefined) {
    throw new Error('ron win requires lastDiscard on kyoku state');
  }
  return seat;
}

function resolveKyokuState(request: AgariScoreRequest): KyokuState {
  if (request.state) return request.state;
  throw new Error('AgariScoreRequest requires state until record-backed view is wired');
}

function resolveWinnerSeatIndex(request: AgariScoreRequest, state: KyokuState): SeatIndex {
  if (typeof request.winner === 'number') return request.winner;
  const deal = request.record ? latestDealEvent(request.record.kyokuLog) : null;
  if (!deal) {
    throw new Error('OriginalSeat winner requires record with deal event');
  }
  return originalSeatToSeatIndex(request.winner as OriginalSeat, deal.dealerOriginalSeat);
}

export function buildAgariHandView(request: AgariScoreRequest): AgariHandView {
  const state = resolveKyokuState(request);
  const winner = resolveWinnerSeatIndex(request, state);
  const { isTsumo, winningTile } = request;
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
