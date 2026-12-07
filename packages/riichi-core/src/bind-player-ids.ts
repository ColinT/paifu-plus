import type { KyokuState } from './kyoku-state.js';
import type { PlayerState } from './player-state.js';
import type { SeatIndex } from './seat.js';

function clonePlayer(player: PlayerState): PlayerState {
  return {
    ...player,
    concealed: player.concealed.slice(),
    melds: player.melds.map((meld) => ({ ...meld, tiles: [...meld.tiles] })),
    discards: player.discards.slice(),
  };
}

function cloneKyokuState(state: KyokuState): KyokuState {
  return {
    ...state,
    tileCatalog: state.tileCatalog,
    players: [
      clonePlayer(state.players[0]),
      clonePlayer(state.players[1]),
      clonePlayer(state.players[2]),
      clonePlayer(state.players[3]),
    ],
    wall: state.wall.slice(),
    deadWall: state.deadWall.slice(),
    doraIndicators: state.doraIndicators.slice(),
    uraIndicators: state.uraIndicators.slice(),
    claimPasses: new Set(state.claimPasses),
    claimWindowCalls: new Map(state.claimWindowCalls),
    pendingClaims: state.pendingClaims.slice(),
    exhaustiveDraw: state.exhaustiveDraw
      ? {
          orderStartSeat: state.exhaustiveDraw.orderStartSeat,
          declarations: state.exhaustiveDraw.declarations.slice() as [
            boolean | null,
            boolean | null,
            boolean | null,
            boolean | null,
          ],
        }
      : null,
  };
}

export function bindPlayerIds(
  state: KyokuState,
  bindings: readonly ({ seat: SeatIndex; playerId: string; displayName: string } | null)[],
): KyokuState {
  const next = cloneKyokuState(state);
  for (const binding of bindings) {
    if (!binding) continue;
    next.players[binding.seat].playerId = binding.playerId;
    next.players[binding.seat].displayName = binding.displayName;
  }
  return next;
}
