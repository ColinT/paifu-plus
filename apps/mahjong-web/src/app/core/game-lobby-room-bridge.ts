import { DestroyRef, Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { createLobbyRoomScene, type LobbyRoomSceneHandle } from '@paifu/playcanvas-table';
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

  mountLobbyRoomCanvas(canvas: HTMLCanvasElement): void {
    this.scene?.destroy();
    this.scene = createLobbyRoomScene({
      canvas,
      handlers: {
        onCreateRoom: () => {
          void this.createRoom();
        },
        onJoinRoom: () => {
          void this.joinRoom();
        },
        onSelectRulesetWireId: (rulesetWireId: string) => {
          this.uiState.createRulesetWireId.set(rulesetWireId);
          this.pushViewModel();
        },
        onJoinRoomIdChange: (joinRoomId: string) => {
          this.uiState.joinRoomId.set(joinRoomId);
        },
        onJoinFieldFocusChange: () => {
          // Focus state lives in PlayCanvas; view model unchanged.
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
      formStatus: this.uiState.formStatus(),
    });
    scene.setViewModel(viewModel);
  }

  private async createRoom(): Promise<void> {
    this.uiState.isBusy.set(true);
    this.uiState.formStatus.set(idleLobbyFormStatus());
    try {
      const assignedRoomId = await this.room.connectCreateRoom(this.uiState.createRulesetWireId());
      await this.router.navigate(['/room', assignedRoomId]);
    } catch {
      const message = getUnlinkedErrorMessage(this.room.roomLink()) ?? 'Could not create room';
      this.uiState.formStatus.set({ kind: LobbyFormStatusKind.Error, message });
      this.pushViewModel();
    } finally {
      this.uiState.isBusy.set(false);
      this.pushViewModel();
    }
  }

  private async joinRoom(): Promise<void> {
    this.uiState.isBusy.set(true);
    this.uiState.formStatus.set(idleLobbyFormStatus());
    const roomId = this.uiState.joinRoomId().trim();
    if (!roomId) {
      this.uiState.formStatus.set({
        kind: LobbyFormStatusKind.Error,
        message: 'Enter a room number',
      });
      this.uiState.isBusy.set(false);
      this.pushViewModel();
      return;
    }
    try {
      await this.room.connectJoinRoom(roomId);
      await this.router.navigate(['/room', roomId]);
    } catch {
      const message = getUnlinkedErrorMessage(this.room.roomLink()) ?? 'Could not join room';
      this.uiState.formStatus.set({ kind: LobbyFormStatusKind.Error, message });
      this.pushViewModel();
    } finally {
      this.uiState.isBusy.set(false);
      this.pushViewModel();
    }
  }
}
