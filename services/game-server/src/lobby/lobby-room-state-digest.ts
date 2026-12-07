import { createHash } from 'node:crypto';
import type { RoomSeatState } from '@paifu/game-protocol';

export type SharedLobbyRoomState = {
  readonly rulesetId: string;
  readonly seatCount: number;
  readonly seats: readonly RoomSeatState[];
  readonly hostSeat: number;
  readonly isReadyToStart: boolean;
  readonly gamePhase: string;
};

/** Stable digest of lobby fields every seated client agrees on (excludes per-viewer `selfSeat`). */
export function getLobbyRoomStateRevision(shared: SharedLobbyRoomState): string {
  const canonical = JSON.stringify({
    gamePhase: shared.gamePhase,
    hostSeat: shared.hostSeat,
    isReadyToStart: shared.isReadyToStart,
    rulesetId: shared.rulesetId,
    seatCount: shared.seatCount,
    seats: shared.seats,
  });
  return createHash('sha256').update(canonical).digest('hex');
}
