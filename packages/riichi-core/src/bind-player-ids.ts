import type { KyokuState } from './kyoku-state.js';
import { mapKyokuPlayers } from './kyoku-players.js';
import type { PlayerState } from './player-state.js';
import type { OriginalSeat } from './seats/original-seat.js';

function clonePlayer(player: PlayerState): PlayerState {
  return {
    ...player,
    concealed: player.concealed.slice(),
    discards: player.discards.slice(),
  };
}

function cloneKyokuState(state: KyokuState): KyokuState {
  return {
    ...state,
    tileCatalog: state.tileCatalog,
    players: mapKyokuPlayers(state.players, (player) => clonePlayer(player)),
    wall: state.wall.slice(),
    deadWall: state.deadWall.slice(),
    doraIndicators: state.doraIndicators.slice(),
    uraIndicators: state.uraIndicators.slice(),
    claimPasses: new Set(state.claimPasses),
    claimWindowCalls: new Map(state.claimWindowCalls),
    pendingClaims: state.pendingClaims.slice(),
    exhaustiveDraw: state.exhaustiveDraw
      ? {
          orderStartOriginalSeat: state.exhaustiveDraw.orderStartOriginalSeat,
          declarations: { ...state.exhaustiveDraw.declarations },
        }
      : null,
  };
}

export function bindPlayerIds(
  state: KyokuState,
  bindings: readonly ({
    originalSeat: OriginalSeat;
    playerId: string;
    displayName: string;
  } | null)[],
): KyokuState {
  const next = cloneKyokuState(state);
  for (const binding of bindings) {
    if (!binding) continue;
    const player = next.players[binding.originalSeat];
    player.playerId = binding.playerId;
    player.displayName = binding.displayName;
  }
  return next;
}
