export type LobbyRoomSceneHandlers = {
  readonly onCreateRoomWithRulesetWireId: (rulesetWireId: string) => void;
  readonly onJoinRoom: () => void;
  readonly onCancelPendingRoomLink: () => void;
  readonly onJoinRoomIdChange: (joinRoomId: string) => void;
  readonly onReady: () => void;
  readonly onCancelReady: () => void;
  readonly onStartMatch: () => void;
  readonly onLeaveRoom: () => void;
  readonly onAssignCpu: (wireSeatIndex: number) => void;
  readonly onUnassignCpu: (wireSeatIndex: number) => void;
  readonly onKickPlayer: (wireSeatIndex: number) => void;
  readonly onNavigateLobby: () => void;
};
