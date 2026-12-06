import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { GameActionKind, MatchGamePhase, RoomLobbySeatKind } from '@paifu/game-protocol';
import { MatchRoomSessionService } from '../core/match-room-session.service';

@Component({
  selector: 'app-table',
  imports: [RouterLink],
  templateUrl: './table-page.component.html',
  styleUrl: './table-page.component.scss',
})
export class TablePageComponent {
  private readonly match = inject(MatchRoomSessionService);
  private readonly route = inject(ActivatedRoute);

  readonly roomState = this.match.roomState;
  readonly snapshot = this.match.snapshot;

  readonly roomId = computed(() => this.route.snapshot.paramMap.get('roomId') ?? '');

  readonly isHost = computed(() => this.roomState()?.selfSeat === 0);

  readonly concealed = computed(() => this.snapshot()?.concealed ?? []);

  readonly legalDiscards = computed(() => {
    const snap = this.snapshot();
    if (!snap) return [];
    return snap.legalActions.filter((action) => action.kind === GameActionKind.Discard);
  });

  readonly catalog = computed(() => this.snapshot()?.tileCatalog ?? []);

  tileLabel(index: number): string {
    const id = this.catalog()[index];
    return id ?? `#${index}`;
  }

  assignCpu(seat: number): void {
    this.match.assignCpu(seat);
  }

  canDiscard(tileIndex: number): boolean {
    return this.legalDiscards().some((action) => action.tile === tileIndex);
  }

  discard(tileIndex: number): void {
    this.match.discardTile(tileIndex);
  }

  seatLabel(kind: RoomLobbySeatKind, index: number): string {
    const names = ['East', 'South', 'West', 'North'];
    return `${names[index]}: ${kind}`;
  }

  protected readonly MatchGamePhase = MatchGamePhase;
  protected readonly RoomLobbySeatKind = RoomLobbySeatKind;
}
