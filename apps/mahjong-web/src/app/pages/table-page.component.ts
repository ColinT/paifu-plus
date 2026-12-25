import { AfterViewInit, Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { MatchGamePhase } from '@paifu/game-protocol';
import { map } from 'rxjs';
import { bootTableToLobbyWithMessage } from '../core/boot-table-to-lobby-with-message.js';
import { getUnlinkedErrorMessage, RoomLinkKind } from '../core/game-room-link-state.js';
import { GameRoomSessionService } from '../core/game-room-session.service';
import { GameTableBridge } from '../core/game-table-bridge.js';
import { LobbyRoomUiStateService } from '../core/lobby-room-ui-state.service.js';

@Component({
  selector: 'app-table',
  providers: [GameTableBridge],
  templateUrl: './table-page.component.html',
  styleUrl: './table-page.component.scss',
})
export class TablePageComponent implements AfterViewInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tableBridge = inject(GameTableBridge);
  private readonly room = inject(GameRoomSessionService);
  private readonly lobbyUiState = inject(LobbyRoomUiStateService);

  readonly tableCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('tableCanvas');

  private readonly roomIdFromRoute = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('roomId'))),
    { initialValue: this.route.snapshot.paramMap.get('roomId') },
  );

  constructor() {
    effect(() => {
      const link = this.room.roomLink();
      const roomIdFromRoute = this.roomIdFromRoute();

      const unlinkedErrorMessage = getUnlinkedErrorMessage(link);
      if (unlinkedErrorMessage !== undefined) {
        bootTableToLobbyWithMessage(this.router, this.lobbyUiState, unlinkedErrorMessage);
        return;
      }

      if (link.kind === RoomLinkKind.Kicked) {
        bootTableToLobbyWithMessage(this.router, this.lobbyUiState, link.reason);
        return;
      }

      if (
        link.kind === RoomLinkKind.Linked &&
        roomIdFromRoute !== null &&
        link.room.roomId !== roomIdFromRoute
      ) {
        bootTableToLobbyWithMessage(this.router, this.lobbyUiState, 'Could not join room');
        return;
      }

      if (
        link.kind === RoomLinkKind.Linked &&
        roomIdFromRoute !== null &&
        link.room.roomId === roomIdFromRoute &&
        link.room.gamePhase === MatchGamePhase.Waiting
      ) {
        void this.router.navigate(['/room', roomIdFromRoute]);
        return;
      }

      this.tableBridge.pushRoomLink(link);
      this.room.isRiichiArmed();
    });
  }

  ngAfterViewInit(): void {
    this.tableBridge.mountTableCanvas(this.tableCanvas().nativeElement);
  }
}
