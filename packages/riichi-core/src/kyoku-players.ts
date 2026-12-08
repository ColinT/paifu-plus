import { OriginalSeat } from './seats/original-seat.js';
import type { PlayerState } from './player-state.js';

export type KyokuPlayers = Readonly<Record<OriginalSeat, PlayerState>>;

export function createKyokuPlayers(
  createPlayer: (originalSeat: OriginalSeat) => PlayerState,
): KyokuPlayers {
  return {
    [OriginalSeat.East]: createPlayer(OriginalSeat.East),
    [OriginalSeat.South]: createPlayer(OriginalSeat.South),
    [OriginalSeat.West]: createPlayer(OriginalSeat.West),
    [OriginalSeat.North]: createPlayer(OriginalSeat.North),
  };
}

export function mapKyokuPlayers(
  players: KyokuPlayers,
  callback: (player: PlayerState, originalSeat: OriginalSeat) => PlayerState,
): KyokuPlayers {
  return {
    [OriginalSeat.East]: callback(players[OriginalSeat.East], OriginalSeat.East),
    [OriginalSeat.South]: callback(players[OriginalSeat.South], OriginalSeat.South),
    [OriginalSeat.West]: callback(players[OriginalSeat.West], OriginalSeat.West),
    [OriginalSeat.North]: callback(players[OriginalSeat.North], OriginalSeat.North),
  };
}
