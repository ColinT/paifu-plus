export enum LobbyRoomScreenKind {
  Lobby = 'lobby',
  Room = 'room',
  Pending = 'pending',
  RoomError = 'room_error',
}

export enum LobbyRoomPendingActionKind {
  CreateRoom = 'create_room',
  JoinRoom = 'join_room',
  ConnectRoom = 'connect_room',
}

export enum LobbyRoomFormStatusKind {
  Idle = 'idle',
  Error = 'error',
}

export type LobbyRoomFormStatus =
  | { readonly kind: LobbyRoomFormStatusKind.Idle }
  | { readonly kind: LobbyRoomFormStatusKind.Error; readonly message: string };

export type LobbyRoomRulesetOptionViewModel = {
  readonly rulesetWireId: string;
  readonly displayName: string;
  readonly isSelected: boolean;
};

export enum LobbyRoomSeatHostActionKind {
  None = 'none',
  AddCpu = 'add_cpu',
  RemoveCpu = 'remove_cpu',
  KickPlayer = 'kick_player',
}

export type LobbyRoomSeatRowViewModel = {
  readonly label: string;
  readonly hostActionKind: LobbyRoomSeatHostActionKind;
  /** Wire trust boundary: compass-order seat index for lobby CPU / kick messages. */
  readonly wireSeatIndex: number;
};

export type LobbyRoomViewModel =
  | {
      readonly kind: LobbyRoomScreenKind.Lobby;
      readonly rulesetOptions: readonly LobbyRoomRulesetOptionViewModel[];
      readonly joinRoomId: string;
      readonly formStatus: LobbyRoomFormStatus;
    }
  | {
      readonly kind: LobbyRoomScreenKind.Pending;
      readonly pendingAction: LobbyRoomPendingActionKind;
      readonly roomId?: string;
    }
  | {
      readonly kind: LobbyRoomScreenKind.RoomError;
      readonly message: string;
    }
  | {
      readonly kind: LobbyRoomScreenKind.Room;
      readonly roomId: string;
      readonly rulesetDisplayName: string;
      readonly phaseLine: string;
      readonly isReadyToStartBannerShown: boolean;
      readonly seatRows: readonly LobbyRoomSeatRowViewModel[];
      readonly isReadyButtonShown: boolean;
      readonly isCancelReadyButtonShown: boolean;
      readonly isStartHandButtonShown: boolean;
      readonly isLeaveRoomButtonShown: boolean;
    };
