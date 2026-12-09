import {
  AfterViewInit,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  MatchGamePhase,
  MatchSnapshotHandKind,
  type MatchSnapshotHandShown,
} from '@paifu/game-protocol';
import { GameRoomSessionService } from '../core/game-room-session.service';
import { GameTableBridge } from '../core/game-table-bridge';
import { HandViewKind, RoomLinkKind } from '../core/game-room-link-state';
import { environment } from '../../environments/environment';
import { TableCameraTuningDebugPanelComponent } from './table-camera-tuning-debug-panel.component';
import { TableCameraTuningKey } from '@paifu/playcanvas-table';

@Component({
  selector: 'app-table',
  imports: [RouterLink, TableCameraTuningDebugPanelComponent],
  providers: [GameTableBridge],
  templateUrl: './table-page.component.html',
  styleUrl: './table-page.component.scss',
})
export class TablePageComponent implements AfterViewInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tableBridge = inject(GameTableBridge);
  readonly room = inject(GameRoomSessionService);

  readonly tableCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('tableCanvas');
  readonly showTableCameraTuningDebug = !environment.production;
  readonly tableCameraTuning = this.tableBridge.tableCameraTuning;

  readonly roomId = computed(() => this.route.snapshot.paramMap.get('roomId') ?? '');

  readonly shownMatchHand = computed((): MatchSnapshotHandShown | undefined => {
    const link = this.room.roomLink();
    if (link.kind !== RoomLinkKind.Linked || link.hand.kind !== HandViewKind.Shown) {
      return undefined;
    }
    const matchHand = link.hand.snapshot.hand;
    return matchHand.kind === MatchSnapshotHandKind.Shown ? matchHand : undefined;
  });

  readonly statusLine = computed(() => {
    const link = this.room.roomLink();
    const matchHand = this.shownMatchHand();
    if (matchHand !== undefined) {
      return `Phase: ${matchHand.kyoku.phase} · Seat: ${matchHand.selfOriginalSeat}`;
    }
    if (link.kind === RoomLinkKind.Linked && link.room.gamePhase === MatchGamePhase.Playing) {
      return 'Syncing match…';
    }
    return 'Waiting for match state…';
  });

  constructor() {
    effect(() => {
      const link = this.room.roomLink();
      this.tableBridge.pushRoomLink(link);
      if (
        link.kind === RoomLinkKind.Linked &&
        link.room.gamePhase === MatchGamePhase.Waiting &&
        link.room.roomId === this.roomId()
      ) {
        void this.router.navigate(['/room', link.room.roomId]);
      }
    });
  }

  ngAfterViewInit(): void {
    this.tableBridge.mountTableCanvas(this.tableCanvas().nativeElement);
    this.tableBridge.pushRoomLink(this.room.roomLink());
  }

  onTableCameraTuningChange(change: { key: TableCameraTuningKey; value: number }): void {
    this.tableBridge.setTableCameraTuningKey(change.key, change.value);
  }

  onTableCameraTuningReset(): void {
    this.tableBridge.resetTableCameraTuning();
  }
}
