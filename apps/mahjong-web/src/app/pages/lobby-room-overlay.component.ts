import { Component, HostListener, inject } from '@angular/core';
import {
  getJoinRoomIdAfterBackspace,
  getJoinRoomIdAfterClear,
  getJoinRoomIdAfterDigit,
  getLobbyRoomPendingStatusLabel,
  LobbyRoomFormStatusKind,
  LobbyRoomScreenKind,
  LobbyRoomSeatHostActionKind,
} from '@paifu/playcanvas-table';
import { GameLobbyRoomBridge } from '../core/game-lobby-room-bridge.js';
import { getLobbySeatHostActionLabel } from '../core/get-lobby-seat-host-action-label.js';
import { PlayOverlayFrameComponent } from '../ui/play-overlay-frame.component.js';
import { PlayOverlayPendingComponent } from '../ui/play-overlay-pending.component.js';
import { PlayOverlayStageComponent } from '../ui/play-overlay-stage.component.js';
import { PlayUiButtonComponent } from '../ui/play-ui-button.component.js';
import { PlayUiControlLayout } from '../ui/play-ui-control-layout.js';
import { PlayUiPanelComponent } from '../ui/play-ui-panel.component.js';
import { PlayUiPanelLayout } from '../ui/play-ui-panel-layout.js';

const LOBBY_NUMPAD_LABELS = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'Clear',
  '0',
  'Enter',
] as const;

@Component({
  host: {
    class: 'absolute inset-0 z-[1]',
  },
  imports: [
    PlayOverlayFrameComponent,
    PlayOverlayPendingComponent,
    PlayOverlayStageComponent,
    PlayUiButtonComponent,
    PlayUiPanelComponent,
  ],
  selector: 'app-lobby-room-overlay',
  templateUrl: './lobby-room-overlay.component.html',
})
export class LobbyRoomOverlayComponent {
  protected readonly bridge = inject(GameLobbyRoomBridge);

  protected readonly lobbyRoomScreenKind = LobbyRoomScreenKind;
  protected readonly lobbyRoomFormStatusKind = LobbyRoomFormStatusKind;
  protected readonly lobbyRoomSeatHostActionKind = LobbyRoomSeatHostActionKind;
  protected readonly numpadLabels = LOBBY_NUMPAD_LABELS;
  protected readonly getLobbySeatHostActionLabel = getLobbySeatHostActionLabel;
  protected readonly getLobbyRoomPendingStatusLabel = getLobbyRoomPendingStatusLabel;
  protected readonly playUiControlLayout = PlayUiControlLayout;
  protected readonly playUiPanelLayout = PlayUiPanelLayout;

  protected readonly joinRoomInputPlaceholder = 'Room number';
  protected readonly joinRoomIdMaxLength = 5;

  readonly viewModel = this.bridge.viewModel;

  protected onRulesetTap(rulesetWireId: string): void {
    this.bridge.createRoomWithRulesetWireId(rulesetWireId);
  }

  protected onNumpadTap(label: string): void {
    const viewModel = this.viewModel();
    if (viewModel.kind !== LobbyRoomScreenKind.Lobby) {
      return;
    }
    const currentJoinRoomId = viewModel.joinRoomId;
    if (label === 'Clear') {
      this.bridge.setJoinRoomId(getJoinRoomIdAfterClear());
      return;
    }
    if (label === 'Enter') {
      this.bridge.joinRoom();
      return;
    }
    this.bridge.setJoinRoomId(getJoinRoomIdAfterDigit(currentJoinRoomId, label));
  }

  protected onJoinFieldInput(rawValue: string): void {
    const digitsOnly = rawValue.replace(/\D/g, '').slice(0, this.joinRoomIdMaxLength);
    this.bridge.setJoinRoomId(digitsOnly);
  }

  protected onSeatHostAction(
    wireSeatIndex: number,
    hostActionKind: LobbyRoomSeatHostActionKind,
  ): void {
    switch (hostActionKind) {
      case LobbyRoomSeatHostActionKind.AddCpu:
        this.bridge.onAssignCpu(wireSeatIndex);
        break;
      case LobbyRoomSeatHostActionKind.RemoveCpu:
        this.bridge.onUnassignCpu(wireSeatIndex);
        break;
      case LobbyRoomSeatHostActionKind.KickPlayer:
        this.bridge.onKickPlayer(wireSeatIndex);
        break;
      case LobbyRoomSeatHostActionKind.None:
        break;
      default: {
        const exhaustive: never = hostActionKind;
        return exhaustive;
      }
    }
  }

  @HostListener('document:keydown', ['$event'])
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (this.viewModel().kind !== LobbyRoomScreenKind.Lobby) {
      return;
    }
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('input, textarea, select, button')) {
      return;
    }
    if (event.key >= '0' && event.key <= '9') {
      event.preventDefault();
      const viewModel = this.viewModel();
      if (viewModel.kind !== LobbyRoomScreenKind.Lobby) {
        return;
      }
      this.bridge.setJoinRoomId(getJoinRoomIdAfterDigit(viewModel.joinRoomId, event.key));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      this.bridge.joinRoom();
      return;
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      const viewModel = this.viewModel();
      if (viewModel.kind !== LobbyRoomScreenKind.Lobby) {
        return;
      }
      this.bridge.setJoinRoomId(getJoinRoomIdAfterBackspace(viewModel.joinRoomId));
    }
  }
}
