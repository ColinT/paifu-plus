import { Component, computed, effect, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GameActionKind, MatchGamePhase } from '@paifu/game-protocol';
import { GameRoomSessionService } from '../core/game-room-session.service';

@Component({
  selector: 'app-table',
  imports: [RouterLink],
  templateUrl: './table-page.component.html',
  styleUrl: './table-page.component.scss',
})
export class TablePageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly room = inject(GameRoomSessionService);

  readonly roomId = computed(() => this.route.snapshot.paramMap.get('roomId') ?? '');
  readonly snapshot = this.room.snapshot;

  readonly concealed = computed(() => this.snapshot()?.concealed ?? []);

  readonly legalDiscards = computed(() => {
    const snap = this.snapshot();
    if (!snap) return [];
    return snap.legalActions.filter((action) => action.kind === GameActionKind.Discard);
  });

  readonly catalog = computed(() => this.snapshot()?.tileCatalog ?? []);

  constructor() {
    effect(() => {
      const state = this.room.roomState();
      if (state?.gamePhase === MatchGamePhase.Waiting && state.roomId === this.roomId()) {
        void this.router.navigate(['/room', state.roomId]);
      }
    });
  }

  tileLabel(index: number): string {
    const id = this.catalog()[index];
    return id ?? `#${index}`;
  }

  canDiscard(tileIndex: number): boolean {
    return this.legalDiscards().some((action) => action.tile === tileIndex);
  }

  discard(tileIndex: number): void {
    this.room.discardTile(tileIndex);
  }
}
