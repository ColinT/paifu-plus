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
  GameActionKind,
  KyokuTurnPhase,
  MatchGamePhase,
  MatchSnapshotHandKind,
  type GameAction,
  type GameActionMeldTile,
  type MatchSnapshot,
  type MatchSnapshotHandShown,
} from '@paifu/game-protocol';
import { GameRoomSessionService } from '../core/game-room-session.service';
import { GameTableBridge } from '../core/game-table-bridge';
import { HandViewKind, RoomLinkKind } from '../core/game-room-link-state';
import { getClaimActionTrackKey } from '../core/get-claim-action-track-key';
import { getTileFaceAssetBasename, type TileId } from '@paifu/tiles';
@Component({
  selector: 'app-table',
  imports: [RouterLink],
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

  readonly roomId = computed(() => this.route.snapshot.paramMap.get('roomId') ?? '');

  readonly shownMatchSnapshot = computed((): MatchSnapshot | undefined => {
    const link = this.room.roomLink();
    if (link.kind !== RoomLinkKind.Linked || link.hand.kind !== HandViewKind.Shown) {
      return undefined;
    }
    return link.hand.snapshot;
  });

  readonly shownMatchHand = computed((): MatchSnapshotHandShown | undefined => {
    const snapshot = this.shownMatchSnapshot();
    if (snapshot === undefined) {
      return undefined;
    }
    const matchHand = snapshot.hand;
    return matchHand.kind === MatchSnapshotHandKind.Shown ? matchHand : undefined;
  });

  readonly claimWindowActions = computed((): readonly GameAction[] => {
    const matchHand = this.shownMatchHand();
    if (matchHand === undefined || matchHand.kyoku.phase !== KyokuTurnPhase.ClaimWindow) {
      return [];
    }
    const actions = matchHand.legalActions.filter(
      (action) =>
        action.kind === GameActionKind.Pass ||
        action.kind === GameActionKind.Pon ||
        action.kind === GameActionKind.Chi ||
        action.kind === GameActionKind.Daiminkan,
    );
    const hasRealCallOption = actions.some(
      (action) =>
        action.kind === GameActionKind.Pon ||
        action.kind === GameActionKind.Chi ||
        action.kind === GameActionKind.Daiminkan,
    );
    // Pass is always legal during a claim window, even with nothing to call — don't pop up a
    // choice when passing is the only option.
    if (!hasRealCallOption) {
      return [];
    }
    return actions;
  });

  /**
   * Ankan/Kakan are self-declared on the player's own turn (an alternative to discarding), not
   * claimed from another seat's discard — offered whenever legal during `Discard` phase on the
   * self seat, same turn as the discard-tile hand interaction.
   */
  readonly selfKanActions = computed((): readonly GameAction[] => {
    const matchHand = this.shownMatchHand();
    if (matchHand === undefined || matchHand.kyoku.phase !== KyokuTurnPhase.Discard) {
      return [];
    }
    if (matchHand.kyoku.turnOriginalSeat !== matchHand.selfOriginalSeat) {
      return [];
    }
    return matchHand.legalActions.filter(
      (action) => action.kind === GameActionKind.Ankan || action.kind === GameActionKind.Kakan,
    );
  });

  readonly claimActionTrackKey = getClaimActionTrackKey;
  readonly gameActionKind = GameActionKind;

  /** True for every meld-forming action kind these action bars render as a row of tiles. */
  isMeldFormingAction(action: GameAction): action is Extract<
    GameAction,
    {
      kind:
        | GameActionKind.Pon
        | GameActionKind.Chi
        | GameActionKind.Ankan
        | GameActionKind.Daiminkan
        | GameActionKind.Kakan;
    }
  > {
    return (
      action.kind === GameActionKind.Pon ||
      action.kind === GameActionKind.Chi ||
      action.kind === GameActionKind.Ankan ||
      action.kind === GameActionKind.Daiminkan ||
      action.kind === GameActionKind.Kakan
    );
  }

  /** The server already resolved the resulting meld's tile shape — see `GameActionMeldTile`. */
  getMeldTilesForAction(
    action: Extract<
      GameAction,
      {
        kind:
          | GameActionKind.Pon
          | GameActionKind.Chi
          | GameActionKind.Ankan
          | GameActionKind.Daiminkan
          | GameActionKind.Kakan;
      }
    >,
  ): readonly GameActionMeldTile[] {
    return action.tiles;
  }

  getTileFaceImageUrl(tileId: TileId): string {
    return `/tiles/${getTileFaceAssetBasename(tileId)}.svg`;
  }

  readonly statusLine = computed(() => {
    const link = this.room.roomLink();
    const matchHand = this.shownMatchHand();
    if (matchHand !== undefined) {
      const claimCount = this.claimWindowActions().length;
      const claimHint =
        matchHand.kyoku.phase === KyokuTurnPhase.ClaimWindow && claimCount > 0
          ? ` · ${claimCount} call option(s)`
          : '';
      return `Phase: ${matchHand.kyoku.phase} · Seat: ${matchHand.selfOriginalSeat}${claimHint}`;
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

  onClaimAction(action: GameAction): void {
    this.room.submitGameAction(action);
  }

  onSelfKanAction(action: GameAction): void {
    this.room.submitGameAction(action);
  }
}
