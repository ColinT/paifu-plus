import {
  getSentenceCaseUserMessage,
  MatchGamePhase,
  RoomSeatKind,
  type RoomSeatState,
  type RoomStateServerMessage,
} from '@paifu/game-protocol';
import {
  LobbyRoomFormStatusKind,
  LobbyRoomPendingActionKind,
  LobbyRoomScreenKind,
  LobbyRoomSeatHostActionKind,
  type LobbyRoomFormStatus,
  type LobbyRoomRulesetOptionViewModel,
  type LobbyRoomSeatRowViewModel,
  type LobbyRoomViewModel,
} from '@paifu/playcanvas-table';
import { getRulesetDisplayNameForRulesetId, type RegisteredMatchRuleset } from '@paifu/rulesets';
import { LobbyFormStatusKind, type LobbyFormStatus } from './lobby-form-status.js';
import { RoomLinkKind, UnlinkedOutcomeKind, type RoomLinkState } from './game-room-link-state.js';
import { isLinkedRoomHost, isSelfReadyInLinkedRoom } from './linked-room-queries.js';
import { PlayerShellRouteSegment } from './player-shell-route-segment.js';

function mapLobbyFormStatusToViewModel(status: LobbyFormStatus): LobbyRoomFormStatus {
  if (status.kind === LobbyFormStatusKind.Error) {
    return {
      kind: LobbyRoomFormStatusKind.Error,
      message: getSentenceCaseUserMessage(status.message),
    };
  }
  return { kind: LobbyRoomFormStatusKind.Idle };
}

function getSeatRowLabel(seat: RoomSeatState): string {
  if (!seat.occupied) {
    return '';
  }
  if (seat.kind === RoomSeatKind.Cpu) {
    return 'CPU';
  }
  return seat.displayName;
}

function getSeatHostActionKind(
  room: RoomStateServerMessage,
  seat: RoomSeatState,
  compassSeatIndex: number,
): LobbyRoomSeatHostActionKind {
  if (room.gamePhase !== MatchGamePhase.Waiting || !isLinkedRoomHost(room)) {
    return LobbyRoomSeatHostActionKind.None;
  }
  if (!seat.occupied) {
    return LobbyRoomSeatHostActionKind.AddCpu;
  }
  if (seat.kind === RoomSeatKind.Cpu) {
    return LobbyRoomSeatHostActionKind.RemoveCpu;
  }
  if (seat.kind === RoomSeatKind.Human && compassSeatIndex !== room.selfSeat) {
    return LobbyRoomSeatHostActionKind.KickPlayer;
  }
  return LobbyRoomSeatHostActionKind.None;
}

function buildSeatRowViewModel(
  room: RoomStateServerMessage,
  seat: RoomSeatState,
  lobbySeatIndex: number,
): LobbyRoomSeatRowViewModel {
  return {
    label: getSeatRowLabel(seat),
    hostActionKind: getSeatHostActionKind(room, seat, lobbySeatIndex),
    wireSeatIndex: lobbySeatIndex,
  };
}

export function buildLobbyRoomViewModel(options: {
  readonly routeSegment: PlayerShellRouteSegment;
  readonly roomIdFromRoute: string | undefined;
  readonly roomLink: RoomLinkState;
  readonly registeredRulesets: readonly RegisteredMatchRuleset[];
  readonly createRulesetWireId: string;
  readonly joinRoomId: string;
  readonly isBusy: boolean;
  readonly pendingAction: LobbyRoomPendingActionKind | null;
  readonly formStatus: LobbyFormStatus;
}): LobbyRoomViewModel {
  if (options.routeSegment === PlayerShellRouteSegment.Lobby) {
    if (options.isBusy && options.pendingAction !== null) {
      const trimmedJoinRoomId = options.joinRoomId.trim();
      return {
        kind: LobbyRoomScreenKind.Pending,
        pendingAction: options.pendingAction,
        roomId:
          options.pendingAction === LobbyRoomPendingActionKind.JoinRoom &&
          trimmedJoinRoomId.length > 0
            ? trimmedJoinRoomId
            : undefined,
      };
    }
    const rulesetOptions: LobbyRoomRulesetOptionViewModel[] = options.registeredRulesets.map(
      (ruleset) => ({
        rulesetWireId: ruleset.id,
        displayName: ruleset.displayName,
        isSelected: ruleset.id === options.createRulesetWireId,
      }),
    );
    return {
      kind: LobbyRoomScreenKind.Lobby,
      rulesetOptions,
      joinRoomId: options.joinRoomId,
      formStatus: mapLobbyFormStatusToViewModel(options.formStatus),
    };
  }

  const roomIdFromRoute = options.roomIdFromRoute ?? '';
  const link = options.roomLink;

  if (link.kind === RoomLinkKind.Unlinked) {
    if (link.outcome.kind === UnlinkedOutcomeKind.Error) {
      return {
        kind: LobbyRoomScreenKind.RoomError,
        message: getSentenceCaseUserMessage(link.outcome.message),
      };
    }
    return {
      kind: LobbyRoomScreenKind.Pending,
      pendingAction: LobbyRoomPendingActionKind.ConnectRoom,
      roomId: roomIdFromRoute,
    };
  }

  if (link.kind === RoomLinkKind.Kicked) {
    return {
      kind: LobbyRoomScreenKind.RoomError,
      message: getSentenceCaseUserMessage(link.reason),
    };
  }

  if (link.room.roomId !== roomIdFromRoute) {
    return {
      kind: LobbyRoomScreenKind.Pending,
      pendingAction: LobbyRoomPendingActionKind.ConnectRoom,
      roomId: roomIdFromRoute,
    };
  }

  const room = link.room;
  const seatRows = room.seats.map((seat, lobbySeatIndex) =>
    buildSeatRowViewModel(room, seat, lobbySeatIndex),
  );

  return {
    kind: LobbyRoomScreenKind.Room,
    roomId: room.roomId,
    rulesetDisplayName: getRulesetDisplayNameForRulesetId(room.rulesetId),
    phaseLine: room.gamePhase,
    seatRows,
    isReadyButtonShown: !isSelfReadyInLinkedRoom(room),
    isCancelReadyButtonShown: isSelfReadyInLinkedRoom(room),
    isStartHandButtonShown:
      isLinkedRoomHost(room) && room.isReadyToStart && room.gamePhase === MatchGamePhase.Waiting,
    isLeaveRoomButtonShown: true,
  };
}
