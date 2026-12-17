import {
  AfterViewInit,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import {
  ConcealedTileVisibility,
  GameActionKind,
  KyokuTurnPhase,
  MatchGamePhase,
  MatchSnapshotHandKind,
  type GameAction,
  type GameActionMeldTile,
  type Kyoku,
  type MatchSnapshot,
  type MatchSnapshotHandShown,
  type WallRemainingSlotWire,
} from '@paifu/game-protocol';
import { GameRoomSessionService } from '../core/game-room-session.service';
import { GameTableBridge } from '../core/game-table-bridge';
import { HandViewKind, RoomLinkKind } from '../core/game-room-link-state';
import { getClaimActionTrackKey } from '../core/get-claim-action-track-key';
import { getTileFaceAssetBasename, type TileId } from '@paifu/tiles';

/** A slot in a meld-preview row: one tile, or (kakan only) the called tile with the added tile
 * layered on top of it — the same pairing the 3D table render places beside each other. */
export enum MeldPreviewSlotKind {
  Single = 'single',
  CalledWithAdded = 'calledWithAdded',
}

export type MeldPreviewSlot =
  | { readonly kind: MeldPreviewSlotKind.Single; readonly tile: GameActionMeldTile }
  | {
      readonly kind: MeldPreviewSlotKind.CalledWithAdded;
      readonly calledTile: GameActionMeldTile;
      readonly addedTile: GameActionMeldTile;
    };

@Component({
  selector: 'app-table',
  imports: [RouterLink, NgTemplateOutlet],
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

  readonly meldPreviewSlotKind = MeldPreviewSlotKind;

  /**
   * Lays the resolved meld's tiles out for preview: every tile gets its own slot except kakan's
   * added tile, which pairs with the called tile it upgrades (table render places it flat
   * beside the called tile; the 2D preview layers it on top of the called tile instead).
   */
  getMeldPreviewSlotsForAction(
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
  ): readonly MeldPreviewSlot[] {
    const tiles = this.getMeldTilesForAction(action);
    const addedTile = tiles.find((tile) => tile.isAddedTile);
    const slots: MeldPreviewSlot[] = [];
    for (const tile of tiles) {
      if (tile.isAddedTile) {
        continue;
      }
      if (addedTile !== undefined && tile.isCalledTile) {
        slots.push({ kind: MeldPreviewSlotKind.CalledWithAdded, calledTile: tile, addedTile });
      } else {
        slots.push({ kind: MeldPreviewSlotKind.Single, tile });
      }
    }
    return slots;
  }

  getTileFaceImageUrl(tileId: TileId): string {
    return `/tiles/${getTileFaceAssetBasename(tileId)}.svg`;
  }

  readonly isWallDebugOpen = signal(false);

  readonly wallDebugKyoku = computed((): Kyoku | undefined => this.shownMatchHand()?.kyoku);

  readonly concealedTileVisibility = ConcealedTileVisibility;

  toggleWallDebug(): void {
    this.isWallDebugOpen.update((isOpen) => !isOpen);
  }

  isDoraIndicatorTile(tileId: TileId, kyoku: Kyoku): boolean {
    return kyoku.doraIndicatorTileIds.some((indicatorTileId) => indicatorTileId === tileId);
  }

  getWallSlotTileLabel(wallSlot: WallRemainingSlotWire): string {
    if (wallSlot.tile.kind === ConcealedTileVisibility.Hidden) {
      return 'hidden';
    }
    return wallSlot.tile.tileId;
  }

  /** Yonma ring: 17 stacks per compass side (matches PlayCanvas wall pool). */
  readonly wallStacksPerSide = 17;

  /** Perimeter side in draw order: East → North → West → South (0–3). */
  getWallStackSideSequence(perimeterStackIndex: number): number {
    return Math.floor(perimeterStackIndex / this.wallStacksPerSide);
  }

  /** `WallTile.stackIndex` mod stacks-per-side (authoring stack along that wall). */
  getWallStackIndexOnSide(perimeterStackIndex: number): number {
    return perimeterStackIndex % this.wallStacksPerSide;
  }

  getWallStackSideLabel(sideSequence: number): string {
    switch (sideSequence) {
      case 0:
        return 'E';
      case 1:
        return 'N';
      case 2:
        return 'W';
      case 3:
        return 'S';
      default:
        return '?';
    }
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
