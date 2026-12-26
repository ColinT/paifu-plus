import { computed, Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LobbyRoomPendingActionKind, type LobbyRoomViewModel } from '@paifu/playcanvas-table';
import { getRulesetService } from '@paifu/rulesets';
import { buildLobbyRoomViewModel } from './build-lobby-room-view-model.js';
import { GameRoomSessionService } from './game-room-session.service.js';
import { getUnlinkedErrorMessage } from './game-room-link-state.js';
import { idleLobbyFormStatus, LobbyFormStatusKind } from './lobby-form-status.js';
import { LobbyRoomUiStateService } from './lobby-room-ui-state.service.js';
import { PlayerShellRouteSegment } from './player-shell-route-segment.js';

@Injectable()
export class GameLobbyRoomBridge {
  private readonly router = inject(Router);
  private readonly room = inject(GameRoomSessionService);
  private readonly uiState = inject(LobbyRoomUiStateService);

  private readonly routeSegment = signal<PlayerShellRouteSegment>(PlayerShellRouteSegment.Lobby);
  private readonly roomIdFromRoute = signal<string | undefined>(undefined);
  private isPendingRoomLinkCancelled = false;

  readonly viewModel = computed((): LobbyRoomViewModel =>
    buildLobbyRoomViewModel({
      routeSegment: this.routeSegment(),
      roomIdFromRoute: this.roomIdFromRoute(),
      roomLink: this.room.roomLink(),
      registeredRulesets: getRulesetService().getAllRulesets(),
      createRulesetWireId: this.uiState.createRulesetWireId(),
      joinRoomId: this.uiState.joinRoomId(),
      isBusy: this.uiState.isBusy(),
      pendingAction: this.uiState.pendingAction(),
      formStatus: this.uiState.formStatus(),
    }),
  );

  setRouteContext(
    routeSegment: PlayerShellRouteSegment,
    roomIdFromRoute: string | undefined,
  ): void {
    this.routeSegment.set(routeSegment);
    this.roomIdFromRoute.set(roomIdFromRoute);
  }

  createRoomWithRulesetWireId(rulesetWireId: string): void {
    this.uiState.createRulesetWireId.set(rulesetWireId);
    void this.createRoom();
  }

  setJoinRoomId(joinRoomId: string): void {
    this.uiState.joinRoomId.set(joinRoomId);
  }

  cancelPendingRoomLink(): void {
    this.isPendingRoomLinkCancelled = true;
    this.room.disconnect();
    this.uiState.isBusy.set(false);
    this.uiState.pendingAction.set(null);
    if (this.routeSegment() === PlayerShellRouteSegment.Room) {
      void this.router.navigate(['/lobby']);
    }
  }

  joinRoom(): void {
    void this.joinRoomInternal();
  }

  onReady(): void {
    this.room.setReady();
  }

  onCancelReady(): void {
    this.room.cancelReady();
  }

  onStartMatch(): void {
    this.room.startMatch();
  }

  onLeaveRoom(): void {
    this.room.leaveRoom();
    void this.router.navigate(['/lobby']);
  }

  onAssignCpu(wireSeatIndex: number): void {
    this.room.assignCpu(wireSeatIndex);
  }

  onUnassignCpu(wireSeatIndex: number): void {
    this.room.unassignCpu(wireSeatIndex);
  }

  onKickPlayer(wireSeatIndex: number): void {
    this.room.kickPlayer(wireSeatIndex);
  }

  navigateLobby(): void {
    void this.router.navigate(['/lobby']);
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
    } finally {
      this.clearPendingRoomLinkState();
    }
  }

  private async joinRoomInternal(): Promise<void> {
    if (this.uiState.isBusy()) {
      return;
    }
    const roomId = this.uiState.joinRoomId().trim();
    if (!roomId) {
      this.uiState.formStatus.set({
        kind: LobbyFormStatusKind.Error,
        message: 'Enter a room number',
      });
      return;
    }
    this.isPendingRoomLinkCancelled = false;
    this.uiState.isBusy.set(true);
    this.uiState.pendingAction.set(LobbyRoomPendingActionKind.JoinRoom);
    this.uiState.formStatus.set(idleLobbyFormStatus());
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
    } finally {
      this.clearPendingRoomLinkState();
    }
  }
}
