import type { KyokuState } from '../kyoku-state.js';
import type { RiichiRuleset } from '../riichi-ruleset.js';
import type { SeatIndex } from '../seat.js';
import type { TileId } from '../tile-definition.js';
import type { WinContext } from './types.js';
import { roundWind, seatWind } from './scoring-tile.js';
import { buildWinMatchContext } from './yaku/conditional-yaku-context.js';

export { roundWind, seatWind } from './scoring-tile.js';

export function buildWinContext(
  state: KyokuState,
  winner: SeatIndex,
  isTsumo: boolean,
  winningTile: TileId,
  ruleset: RiichiRuleset,
): WinContext {
  const player = state.players[winner];
  const match = isTsumo
    ? buildWinMatchContext(state, winner, winningTile, { kind: 'tsumo' })
    : buildWinMatchContext(state, winner, winningTile, {
        kind: 'ron',
        loser: ronLoserSeatOrThrow(state),
      });

  return {
    tileCatalog: ruleset.tileset.catalog,
    doraScheme: ruleset.doraScheme,
    concealed: player.concealed.slice(),
    melds: player.melds.map((meld) => ({
      type: meld.kind,
      tiles: [...meld.tiles],
    })),
    winningTile,
    isTsumo,
    seatWind: seatWind(state.dealerSeat, winner),
    roundWind: roundWind(state.round),
    doraIndicators: [...state.doraIndicators],
    uraIndicators: [...state.uraIndicators],
    riichi: player.riichi,
    ippatsu: player.ippatsu,
    match,
    rules: ruleset.scoring,
    yakuScoring: ruleset.yakuScoring,
  };
}

function ronLoserSeatOrThrow(state: KyokuState): SeatIndex {
  const seat = state.lastDiscard?.seat;
  if (seat === undefined) {
    throw new Error('ron win requires lastDiscard on kyoku state');
  }
  return seat;
}
