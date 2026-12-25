export type LobbyRoomSceneHandlers = {
  readonly onCreateRoom: () => void;
  readonly onJoinRoom: () => void;
  readonly onSelectRulesetWireId: (rulesetWireId: string) => void;
  readonly onJoinRoomIdChange: (joinRoomId: string) => void;
  readonly onJoinFieldFocusChange: (isJoinFieldFocused: boolean) => void;
  readonly onReady: () => void;
  readonly onCancelReady: () => void;
  readonly onStartMatch: () => void;
  readonly onLeaveRoom: () => void;
  readonly onAssignCpu: (wireSeatIndex: number) => void;
  readonly onUnassignCpu: (wireSeatIndex: number) => void;
  readonly onKickPlayer: (wireSeatIndex: number) => void;
  readonly onNavigateLobby: () => void;
};
