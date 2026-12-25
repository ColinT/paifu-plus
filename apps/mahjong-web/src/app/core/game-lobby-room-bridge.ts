import { DestroyRef, Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  createLobbyRoomScene,
  LobbyRoomPendingActionKind,
  type LobbyRoomSceneHandle,
} from '@paifu/playcanvas-table';
import { getRulesetService } from '@paifu/rulesets';
import { buildLobbyRoomViewModel } from './build-lobby-room-view-model.js';
import { GameRoomSessionService } from './game-room-session.service.js';
import { getUnlinkedErrorMessage } from './game-room-link-state.js';
import { idleLobbyFormStatus, LobbyFormStatusKind } from './lobby-form-status.js';
import { LobbyRoomUiStateService } from './lobby-room-ui-state.service.js';
import { PlayerShellRouteSegment } from './player-shell-route-segment.js';

@Injectable()
export class GameLobbyRoomBridge {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly room = inject(GameRoomSessionService);
  private readonly uiState = inject(LobbyRoomUiStateService);

  private scene: LobbyRoomSceneHandle | null = null;
  private routeSegment: PlayerShellRouteSegment = PlayerShellRouteSegment.Lobby;
  private roomIdFromRoute: string | undefined;
  private isPendingRoomLinkCancelled = false;

  mountLobbyRoomCanvas(canvas: HTMLCanvasElement): void {
    this.scene?.destroy();
    this.scene = createLobbyRoomScene({
      canvas,
      handlers: {
        onCreateRoomWithRulesetWireId: (rulesetWireId: string) => {
          this.uiState.createRulesetWireId.set(rulesetWireId);
          this.pushViewModel();
          void this.createRoom();
        },
        onJoinRoom: () => {
          void this.joinRoom();
        },
        onCancelPendingRoomLink: () => {
          this.cancelPendingRoomLink();
        },
        onJoinRoomIdChange: (joinRoomId: string) => {
          this.uiState.joinRoomId.set(joinRoomId);
        },
        onReady: () => {
          this.room.setReady();
        },
        onCancelReady: () => {
          this.room.cancelReady();
        },
        onStartMatch: () => {
          this.room.startMatch();
        },
        onLeaveRoom: () => {
          this.room.leaveRoom();
          void this.router.navigate(['/lobby']);
        },
        onAssignCpu: (wireSeatIndex: number) => {
          this.room.assignCpu(wireSeatIndex);
        },
        onUnassignCpu: (wireSeatIndex: number) => {
          this.room.unassignCpu(wireSeatIndex);
        },
        onKickPlayer: (wireSeatIndex: number) => {
          this.room.kickPlayer(wireSeatIndex);
        },
        onNavigateLobby: () => {
          void this.router.navigate(['/lobby']);
        },
      },
    });
    this.destroyRef.onDestroy(() => {
      this.scene?.destroy();
      this.scene = null;
    });
    this.pushViewModel();
  }

  setRouteContext(
    routeSegment: PlayerShellRouteSegment,
    roomIdFromRoute: string | undefined,
  ): void {
    this.routeSegment = routeSegment;
    this.roomIdFromRoute = roomIdFromRoute;
    this.pushViewModel();
  }

  pushViewModel(): void {
    const scene = this.scene;
    if (scene === null) {
      return;
    }
    const viewModel = buildLobbyRoomViewModel({
      routeSegment: this.routeSegment,
      roomIdFromRoute: this.roomIdFromRoute,
      roomLink: this.room.roomLink(),
      registeredRulesets: getRulesetService().getAllRulesets(),
      createRulesetWireId: this.uiState.createRulesetWireId(),
      joinRoomId: this.uiState.joinRoomId(),
      isBusy: this.uiState.isBusy(),
      pendingAction: this.uiState.pendingAction(),
      formStatus: this.uiState.formStatus(),
    });
    scene.setViewModel(viewModel);
  }

  private cancelPendingRoomLink(): void {
    this.isPendingRoomLinkCancelled = true;
    this.room.disconnect();
    this.uiState.isBusy.set(false);
    this.uiState.pendingAction.set(null);
    if (this.routeSegment === PlayerShellRouteSegment.Room) {
      void this.router.navigate(['/lobby']);
    }
    this.pushViewModel();
  }

  private clearPendingRoomLinkState(): void {
    this.uiState.isBusy.set(false);
    this.uiState.pendingAction.set(null);
    this.isPendingRoomLinkCancelled = false;
  }

  private async createRoom(): Promise<void> {
    if (this.uiState.isBusy()) {
      return;
    }
    this.isPendingRoomLinkCancelled = false;
    this.uiState.isBusy.set(true);
    this.uiState.pendingAction.set(LobbyRoomPendingActionKind.CreateRoom);
    this.uiState.formStatus.set(idleLobbyFormStatus());
    this.pushViewModel();
    try {
      const assignedRoomId = await this.room.connectCreateRoom(this.uiState.createRulesetWireId());
      if (this.isPendingRoomLinkCancelled) {
        return;
      }
      await this.router.navigate(['/room', assignedRoomId]);
    } catch {
      if (this.isPendingRoomLinkCancelled) {
        return;
      }
      const message = getUnlinkedErrorMessage(this.room.roomLink()) ?? 'Could not create room';
      this.uiState.formStatus.set({ kind: LobbyFormStatusKind.Error, message });
      this.pushViewModel();
    } finally {
      this.clearPendingRoomLinkState();
      this.pushViewModel();
    }
  }

  private async joinRoom(): Promise<void> {
    if (this.uiState.isBusy()) {
      return;
    }
    const roomId = this.uiState.joinRoomId().trim();
    if (!roomId) {
      this.uiState.formStatus.set({
        kind: LobbyFormStatusKind.Error,
        message: 'Enter a room number',
      });
      this.pushViewModel();
      return;
    }
    this.isPendingRoomLinkCancelled = false;
    this.uiState.isBusy.set(true);
    this.uiState.pendingAction.set(LobbyRoomPendingActionKind.JoinRoom);
    this.uiState.formStatus.set(idleLobbyFormStatus());
    this.pushViewModel();
    try {
      await this.room.connectJoinRoom(roomId);
      if (this.isPendingRoomLinkCancelled) {
        return;
      }
      await this.router.navigate(['/room', roomId]);
    } catch {
      if (this.isPendingRoomLinkCancelled) {
        return;
      }
      const message = getUnlinkedErrorMessage(this.room.roomLink()) ?? 'Could not join room';
      this.uiState.formStatus.set({ kind: LobbyFormStatusKind.Error, message });
      this.pushViewModel();
    } finally {
      this.clearPendingRoomLinkState();
      this.pushViewModel();
    }
  }
}
