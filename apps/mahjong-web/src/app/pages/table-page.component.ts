import { Component, computed, effect, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  GameActionKind,
  MatchGamePhase,
  MatchSnapshotHandKind,
  type GameAction,
  type MatchSnapshotHandShown,
} from '@paifu/game-protocol';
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

  readonly shownMatchHand = computed((): MatchSnapshotHandShown | undefined => {
    const link = this.handView();
    if (link.kind !== HandViewKind.Shown) {
      return undefined;
    }
    const matchHand = link.snapshot.hand;
    return matchHand.kind === MatchSnapshotHandKind.Shown ? matchHand : undefined;
  });

  readonly concealed = computed(() => this.shownMatchHand()?.concealed ?? []);

  readonly legalDiscards = computed(() => {
    const matchHand = this.shownMatchHand();
    if (matchHand === undefined) {
      return [];
    }
    return matchHand.legalActions.filter(
      (action: GameAction) => action.kind === GameActionKind.Discard,
    );
  });

  readonly tileCatalog = computed(() => {
    const link = this.handView();
    return link.kind === HandViewKind.Shown ? link.snapshot.tileCatalog : [];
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
    const catalogId = this.tileCatalog()[wireIndex];
    return catalogId ?? `#${wireIndex}`;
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
