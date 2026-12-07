import { Component, computed, effect, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GameActionKind, MatchGamePhase, type GameAction } from '@paifu/game-protocol';
import { formatTileIdLabel } from '@paifu/riichi-core';
import { GameRoomSessionService } from '../core/game-room-session.service';
import { HandViewKind, RoomLinkKind } from '../core/game-room-link-state';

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

  readonly handView = computed(() => {
    const link = this.room.roomLink();
    if (link.kind !== RoomLinkKind.Linked) {
      return { kind: HandViewKind.Hidden as const };
    }
    return link.hand;
  });

  readonly concealed = computed(() => {
    const hand = this.handView();
    return hand.kind === HandViewKind.Shown ? (hand.snapshot.concealed ?? []) : [];
  });

  readonly legalDiscards = computed(() => {
    const hand = this.handView();
    if (hand.kind !== HandViewKind.Shown) return [];
    return hand.snapshot.legalActions.filter(
      (action: GameAction) => action.kind === GameActionKind.Discard,
    );
  });

  readonly catalog = computed(() => {
    const hand = this.handView();
    return hand.kind === HandViewKind.Shown ? hand.snapshot.tileCatalog : [];
  });

  readonly shownSnapshot = computed(() => {
    const hand = this.handView();
    return hand.kind === HandViewKind.Shown ? hand.snapshot : undefined;
  });

  protected readonly HandViewKind = HandViewKind;

  constructor() {
    effect(() => {
      const link = this.room.roomLink();
      if (
        link.kind === RoomLinkKind.Linked &&
        link.room.gamePhase === MatchGamePhase.Waiting &&
        link.room.roomId === this.roomId()
      ) {
        void this.router.navigate(['/room', link.room.roomId]);
      }
    });
  }

  tileLabel(wireIndex: number): string {
    const tileId = this.catalog()[wireIndex];
    if (tileId === undefined) {
      return `#${wireIndex}`;
    }
    return formatTileIdLabel(tileId);
  }

  canDiscard(tileIndex: number): boolean {
    return this.legalDiscards().some(
      (action: GameAction) => action.kind === GameActionKind.Discard && action.tile === tileIndex,
    );
  }

  discard(tileIndex: number): void {
    this.room.discardTile(tileIndex);
  }
}
