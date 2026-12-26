import { LobbyRoomSeatHostActionKind } from '@paifu/playcanvas-table';

export function getLobbySeatHostActionLabel(kind: LobbyRoomSeatHostActionKind): string | undefined {
  switch (kind) {
    case LobbyRoomSeatHostActionKind.None:
      return undefined;
    case LobbyRoomSeatHostActionKind.AddCpu:
      return 'Add CPU';
    case LobbyRoomSeatHostActionKind.RemoveCpu:
      return 'Remove CPU';
    case LobbyRoomSeatHostActionKind.KickPlayer:
      return 'Remove player';
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}
