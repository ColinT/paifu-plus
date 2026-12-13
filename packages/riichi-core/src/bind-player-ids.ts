import { KyokuTurnPhase } from '@paifu/game-protocol';
import type { KyokuState } from './kyoku-state.js';
import { kyokuStateSharedFields } from './kyoku-state.js';
import { mapKyokuPlayers } from './kyoku-players.js';
import type { PlayerState } from './player-state.js';
import { ORIGINAL_SEATS_COMPASS_ORDER } from './seats/original-seat.js';
import { MatchSeatBindingKind, type MatchSeatBindings } from './match-seat-binding.js';

function clonePlayer(player: PlayerState): PlayerState {
  return {
    ...player,
    concealed: player.concealed.slice(),
    discards: player.discards.slice(),
  };
}

function cloneKyokuState(state: KyokuState): KyokuState {
  const shared = kyokuStateSharedFields(state);
  const players = mapKyokuPlayers(state.players, (player) => clonePlayer(player));
  const base = {
    ...shared,
    players,
    wall: { ...state.wall, liveTileIds: state.wall.liveTileIds.slice() },
    deadWall: state.deadWall.slice(),
    doraIndicators: state.doraIndicators.slice(),
    uraIndicators: state.uraIndicators.slice(),
    claimPasses: new Set(state.claimPasses),
    claimWindowCalls: new Map(state.claimWindowCalls),
    pendingClaims: state.pendingClaims.slice(),
  };

  switch (state.phase) {
    case KyokuTurnPhase.Waiting:
      return { ...base, phase: KyokuTurnPhase.Waiting };
    case KyokuTurnPhase.Draw:
      return {
        ...base,
        phase: KyokuTurnPhase.Draw,
        turnOriginalSeat: state.turnOriginalSeat,
        latestDiscardOrCall: state.latestDiscardOrCall,
      };
    case KyokuTurnPhase.Discard:
      return {
        ...base,
        phase: KyokuTurnPhase.Discard,
        turnOriginalSeat: state.turnOriginalSeat,
        latestDiscardOrCall: state.latestDiscardOrCall,
      };
    case KyokuTurnPhase.ClaimWindow:
      return { ...base, phase: KyokuTurnPhase.ClaimWindow, lastDiscard: { ...state.lastDiscard } };
    case KyokuTurnPhase.ExhaustiveDraw:
      return {
        ...base,
        phase: KyokuTurnPhase.ExhaustiveDraw,
        turnOriginalSeat: state.turnOriginalSeat,
        exhaustiveDraw: {
          orderStartOriginalSeat: state.exhaustiveDraw.orderStartOriginalSeat,
          declarations: { ...state.exhaustiveDraw.declarations },
        },
      };
    case KyokuTurnPhase.Ended:
      return { ...base, phase: KyokuTurnPhase.Ended, handEnd: state.handEnd };
    default: {
      const _exhaustive: never = state;
      throw new Error(`unknown kyoku phase ${String(_exhaustive)}`);
    }
  }
}

export function bindPlayerIds(state: KyokuState, bindings: MatchSeatBindings): KyokuState {
  const next = cloneKyokuState(state);
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const binding = bindings[originalSeat];
    if (binding.kind === MatchSeatBindingKind.Vacant) {
      continue;
    }
    const player = next.players[originalSeat];
    player.playerId = binding.playerId;
    player.displayName = binding.displayName;
  }
  return next;
}
