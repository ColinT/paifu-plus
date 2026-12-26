import { describe, expect, it } from 'vitest';
import {
  MatchGamePhase,
  RoomSeatKind,
  ServerMessageType,
  type RoomStateServerMessage,
} from '@paifu/game-protocol';
import {
  LobbyRoomPendingActionKind,
  LobbyRoomScreenKind,
  LobbyRoomSeatHostActionKind,
} from '@paifu/playcanvas-table';
import { kyokuGameRuleset, tonpuGameRuleset } from '@paifu/rulesets';
import { buildLobbyRoomViewModel } from './build-lobby-room-view-model.js';
import { idleLobbyFormStatus } from './lobby-form-status.js';
import {
  HandViewKind,
  RoomLinkKind,
  UnlinkedOutcomeKind,
  unlinkedRoomLink,
} from './game-room-link-state.js';
import { PlayerShellRouteSegment } from './player-shell-route-segment.js';

function createWaitingHostRoom(): RoomStateServerMessage {
  return {
    type: ServerMessageType.RoomState,
    revision: 'rev',
    roomId: '00456',
    rulesetId: kyokuGameRuleset.id,
    seatCount: 4,
    selfSeat: 0,
    hostSeat: 0,
    seats: [
      {
        occupied: true,
        kind: RoomSeatKind.Human,
        playerId: 'host',
        displayName: 'Host',
        isReady: true,
      },
      { occupied: false },
      { occupied: false },
      { occupied: false },
    ],
    isReadyToStart: true,
    gamePhase: MatchGamePhase.Waiting,
  };
}

describe('buildLobbyRoomViewModel', () => {
  it('builds lobby screen with ruleset selection', () => {
    const viewModel = buildLobbyRoomViewModel({
      routeSegment: PlayerShellRouteSegment.Lobby,
      roomIdFromRoute: undefined,
      roomLink: unlinkedRoomLink(),
      registeredRulesets: [kyokuGameRuleset, tonpuGameRuleset],
      createRulesetWireId: tonpuGameRuleset.id,
      joinRoomId: '12',
      isBusy: false,
      pendingAction: null,
      formStatus: idleLobbyFormStatus(),
    });
    expect(viewModel.kind).toBe(LobbyRoomScreenKind.Lobby);
    if (viewModel.kind !== LobbyRoomScreenKind.Lobby) {
      return;
    }
    expect(viewModel.joinRoomId).toBe('12');
    expect(
      viewModel.rulesetOptions.find((option) => option.rulesetWireId === tonpuGameRuleset.id)
        ?.isSelected,
    ).toBe(true);
  });

  it('maps unlinked room route error', () => {
    const viewModel = buildLobbyRoomViewModel({
      routeSegment: PlayerShellRouteSegment.Room,
      roomIdFromRoute: '00123',
      roomLink: {
        kind: RoomLinkKind.Unlinked,
        outcome: { kind: UnlinkedOutcomeKind.Error, message: 'Room missing' },
      },
      registeredRulesets: [kyokuGameRuleset],
      createRulesetWireId: kyokuGameRuleset.id,
      joinRoomId: '',
      isBusy: false,
      pendingAction: null,
      formStatus: idleLobbyFormStatus(),
    });
    expect(viewModel.kind).toBe(LobbyRoomScreenKind.RoomError);
    if (viewModel.kind !== LobbyRoomScreenKind.RoomError) {
      return;
    }
    expect(viewModel.message).toBe('Room missing');
  });

  it('shows host start and seat cpu action while waiting', () => {
    const room = createWaitingHostRoom();
    const viewModel = buildLobbyRoomViewModel({
      routeSegment: PlayerShellRouteSegment.Room,
      roomIdFromRoute: '00456',
      roomLink: {
        kind: RoomLinkKind.Linked,
        room,
        hand: { kind: HandViewKind.Hidden },
      },
      registeredRulesets: [kyokuGameRuleset],
      createRulesetWireId: kyokuGameRuleset.id,
      joinRoomId: '',
      isBusy: false,
      pendingAction: null,
      formStatus: idleLobbyFormStatus(),
    });
    expect(viewModel.kind).toBe(LobbyRoomScreenKind.Room);
    if (viewModel.kind !== LobbyRoomScreenKind.Room) {
      return;
    }
    expect(viewModel.isStartHandButtonShown).toBe(true);
    expect(viewModel.seatRows[1]?.hostActionKind).toBe(LobbyRoomSeatHostActionKind.AddCpu);
    expect(viewModel.seatRows[0]?.label).toBe('Chair 1: Host (ready) — you');
    expect(viewModel.seatRows[1]?.label).toBe('Chair 2: empty');
  });

  it('shows pending screen while creating a room from lobby', () => {
    const viewModel = buildLobbyRoomViewModel({
      routeSegment: PlayerShellRouteSegment.Lobby,
      roomIdFromRoute: undefined,
      roomLink: unlinkedRoomLink(),
      registeredRulesets: [kyokuGameRuleset],
      createRulesetWireId: kyokuGameRuleset.id,
      joinRoomId: '',
      isBusy: true,
      pendingAction: LobbyRoomPendingActionKind.CreateRoom,
      formStatus: idleLobbyFormStatus(),
    });
    expect(viewModel.kind).toBe(LobbyRoomScreenKind.Pending);
    if (viewModel.kind !== LobbyRoomScreenKind.Pending) {
      return;
    }
    expect(viewModel.pendingAction).toBe(LobbyRoomPendingActionKind.CreateRoom);
  });
});
