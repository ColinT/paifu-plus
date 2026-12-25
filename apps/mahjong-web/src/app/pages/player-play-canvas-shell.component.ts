import { AfterViewInit, Component, effect, ElementRef, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { MatchGamePhase } from '@paifu/game-protocol';
import { filter, map, startWith } from 'rxjs';
import { GameLobbyRoomBridge } from '../core/game-lobby-room-bridge.js';
import { GameRoomSessionService } from '../core/game-room-session.service.js';
import { LobbyRoomUiStateService } from '../core/lobby-room-ui-state.service.js';
import { RoomLinkKind } from '../core/game-room-link-state.js';
import { PlayerShellRouteSegment } from '../core/player-shell-route-segment.js';

@Component({
  selector: 'app-player-play-canvas-shell',
  imports: [RouterOutlet],
  providers: [GameLobbyRoomBridge],
  styleUrl: './player-play-canvas-shell.component.scss',
  templateUrl: './player-play-canvas-shell.component.html',
})
export class PlayerPlayCanvasShellComponent implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly bridge = inject(GameLobbyRoomBridge);
  private readonly room = inject(GameRoomSessionService);
  private readonly uiState = inject(LobbyRoomUiStateService);

  readonly playerCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('playerCanvas');

  private readonly navigationUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.url),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  constructor() {
    effect(() => {
      this.room.roomLink();
      this.uiState.joinRoomId();
      this.uiState.createRulesetWireId();
      this.uiState.isBusy();
      this.uiState.pendingAction();
      this.uiState.formStatus();
      this.navigationUrl();
      this.applyRouteContextFromUrl(this.navigationUrl());
      this.bridge.pushViewModel();
    });

    effect(() => {
      const link = this.room.roomLink();
      if (link.kind === RoomLinkKind.Kicked) {
        void this.router.navigate(['/lobby'], { state: { kicked: link.reason } });
      }
    });

    effect(() => {
      const link = this.room.roomLink();
      const roomId = this.getRoomIdFromUrl(this.navigationUrl());
      if (
        link.kind === RoomLinkKind.Linked &&
        roomId !== undefined &&
        link.room.roomId === roomId &&
        (link.room.gamePhase === MatchGamePhase.Playing ||
          link.room.gamePhase === MatchGamePhase.HandEnd)
      ) {
        void this.router.navigate(['/room', roomId, 'table']);
      }
    });
  }

  ngAfterViewInit(): void {
    this.bridge.mountLobbyRoomCanvas(this.playerCanvas().nativeElement);
    this.applyRouteContextFromUrl(this.navigationUrl());
    this.bridge.pushViewModel();
  }

  private applyRouteContextFromUrl(url: string): void {
    if (url.includes('/lobby')) {
      this.bridge.setRouteContext(PlayerShellRouteSegment.Lobby, undefined);
      return;
    }
    const roomId = this.getRoomIdFromUrl(url);
    if (roomId !== undefined) {
      this.bridge.setRouteContext(PlayerShellRouteSegment.Room, roomId);
    }
  }

  private getRoomIdFromUrl(url: string): string | undefined {
    if (url.includes('/table')) {
      return undefined;
    }
    const match = url.match(/\/room\/([^/]+)/);
    if (match === null) {
      return undefined;
    }
    return match[1];
  }
}
