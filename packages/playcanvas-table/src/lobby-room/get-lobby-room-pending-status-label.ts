import { LobbyRoomPendingActionKind } from './lobby-room-view-model.js';

export function getLobbyRoomPendingStatusLabel(
  pendingAction: LobbyRoomPendingActionKind,
  roomId: string | undefined,
): string {
  switch (pendingAction) {
    case LobbyRoomPendingActionKind.CreateRoom:
      return 'Creating room…';
    case LobbyRoomPendingActionKind.JoinRoom:
      return roomId === undefined || roomId.length === 0
        ? 'Joining room…'
        : `Joining room ${roomId}…`;
    case LobbyRoomPendingActionKind.ConnectRoom:
      return roomId === undefined || roomId.length === 0
        ? 'Connecting…'
        : `Connecting to room ${roomId}…`;
    default: {
      const exhaustive: never = pendingAction;
      return exhaustive;
    }
  }
}
