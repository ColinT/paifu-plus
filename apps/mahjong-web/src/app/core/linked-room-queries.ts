import { RoomSeatKind, type RoomStateServerMessage } from '@paifu/game-protocol';

/** Call only when {@link RoomLinkKind.Linked} — pass {@link RoomStateServerMessage} from that link. */
export function isLinkedRoomHost(room: RoomStateServerMessage): boolean {
  return room.selfSeat === room.hostSeat;
}

/** Human ready at {@link RoomStateServerMessage.selfSeat}; false for CPU or non-human seats. */
export function isSelfReadyInLinkedRoom(room: RoomStateServerMessage): boolean {
  const seat = room.seats[room.selfSeat];
  return seat.occupied && seat.kind === RoomSeatKind.Human ? seat.isReady : false;
}
