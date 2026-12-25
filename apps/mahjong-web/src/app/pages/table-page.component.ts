import { AfterViewInit, Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { GameRoomSessionService } from '../core/game-room-session.service';
import { GameTableBridge } from '../core/game-table-bridge.js';

@Component({
  selector: 'app-table',
  providers: [GameTableBridge],
  templateUrl: './table-page.component.html',
  styleUrl: './table-page.component.scss',
})
export class TablePageComponent implements AfterViewInit {
  private readonly tableBridge = inject(GameTableBridge);
  private readonly room = inject(GameRoomSessionService);

  readonly tableCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('tableCanvas');

  constructor() {
    effect(() => {
      this.tableBridge.pushRoomLink(this.room.roomLink());
      this.room.isRiichiArmed();
    });
  }

  ngAfterViewInit(): void {
    this.tableBridge.mountTableCanvas(this.tableCanvas().nativeElement);
  }
}
