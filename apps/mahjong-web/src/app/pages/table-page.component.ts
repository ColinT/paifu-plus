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
  GameActionKind,
  HandEndKind,
  MatchGamePhase,
  MatchSnapshotHandKind,
  getYakuEnglishDisplayName,
  getSeatWindForOriginalSeat,
  getWindCompassLetter,
  HandEndPaymentParticipant,
  MeldedTileOrigin,
  KyokuTurnPhase,
  ORIGINAL_SEATS_COMPASS_ORDER,
  type HandEndPaymentParty,
  type OriginalSeat,
  type GameAction,
  type GameActionMeldTile,
  type HandEnd,
  type MatchSnapshot,
  type MatchSnapshotHandShown,
  type OccupiedSnapshotSeatState,
} from '@paifu/game-protocol';
import { GameRoomSessionService } from '../core/game-room-session.service';
import { GameTableBridge } from '../core/game-table-bridge';
import { HandViewKind, RoomLinkKind } from '../core/game-room-link-state';
import { getClaimActionTrackKey } from '../core/get-claim-action-track-key';
import { getHandEndPaymentKindLabel } from '../core/get-hand-end-payment-kind-label';
import {
  getHandEndAgariScoringSteps,
  getHandEndAgariWinKindLabel,
} from '../core/get-hand-end-agari-scoring-steps';
import { HandEndOverlayStepKind } from '../core/hand-end-overlay-step-kind';
import {
  getHandEndRevealConcealedTileIdsForDisplay,
  isHandEndRevealRonTileSlotIndex,
} from '../core/get-hand-end-reveal-concealed-tile-ids-for-display';
import { getShownTileIdForHandEndMeldedTile } from '../core/get-shown-tile-id-for-hand-end-melded-tile';
import { getTileFaceAssetBasename, type TileId } from '@paifu/tiles';
import { originalSeatOrdinal } from '@paifu/riichi-core';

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
  private handEndOverlayResetKey: string | undefined;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tableBridge = inject(GameTableBridge);
  readonly room = inject(GameRoomSessionService);

  readonly tableCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('tableCanvas');

  readonly roomId = computed(() => this.route.snapshot.paramMap.get('roomId') ?? '');

  protected readonly handEndKind = HandEndKind;
  protected readonly handEndOverlayStepKind = HandEndOverlayStepKind;
  protected readonly getHandEndAgariWinKindLabel = getHandEndAgariWinKindLabel;
  protected readonly getHandEndPaymentKindLabel = getHandEndPaymentKindLabel;
  protected readonly meldedTileOrigin = MeldedTileOrigin;
  protected readonly getYakuEnglishDisplayName = getYakuEnglishDisplayName;
  protected readonly getShownTileIdForHandEndMeldedTile = getShownTileIdForHandEndMeldedTile;
  protected readonly getHandEndRevealConcealedTileIdsForDisplay =
    getHandEndRevealConcealedTileIdsForDisplay;
  protected readonly isHandEndRevealRonTileSlotIndex = isHandEndRevealRonTileSlotIndex;

  readonly handEndReview = computed(() => this.shownMatchSnapshot()?.handEndReview);

  readonly endedHandEnd = computed((): HandEnd | undefined => {
    const matchHand = this.shownMatchHand();
    if (matchHand === undefined || matchHand.kyoku.phase !== KyokuTurnPhase.Ended) {
      return undefined;
    }
    return matchHand.kyoku.handEnd;
  });

  readonly occupiedSnapshotSeats = computed((): readonly OccupiedSnapshotSeatState[] => {
    const snapshot = this.shownMatchSnapshot();
    if (snapshot === undefined) {
      return [];
    }
    return snapshot.seats.filter((seat): seat is OccupiedSnapshotSeatState => seat.occupied);
  });

  readonly showHandEndOverlay = computed(() => {
    const link = this.room.roomLink();
    return (
      link.kind === RoomLinkKind.Linked &&
      link.room.gamePhase === MatchGamePhase.HandEnd &&
      this.endedHandEnd() !== undefined
    );
  });

  readonly isMatchEndOverlay = computed(() => this.handEndReview()?.isMatchEnded === true);

  readonly handEndOverlayStepIndex = signal(0);

  readonly handEndAgariScoringSteps = computed(() => {
    const handEnd = this.endedHandEnd();
    const matchHand = this.shownMatchHand();
    if (handEnd === undefined || matchHand === undefined) {
      return [];
    }
    if (handEnd.kind !== HandEndKind.Tsumo && handEnd.kind !== HandEndKind.Ron) {
      return [];
    }
    return getHandEndAgariScoringSteps(
      handEnd,
      matchHand.kyoku.dealerOriginalSeat,
      handEnd.winReveals,
    );
  });

  readonly handEndOverlayStepKindForIndex = computed((): HandEndOverlayStepKind => {
    const handEnd = this.endedHandEnd();
    if (handEnd === undefined) {
      return HandEndOverlayStepKind.Scoring;
    }
    if (handEnd.kind === HandEndKind.Ryuukyoku) {
      return this.handEndOverlayStepIndex() === 0
        ? HandEndOverlayStepKind.Scoring
        : HandEndOverlayStepKind.Settlement;
    }
    const scoringCount = this.handEndAgariScoringSteps().length;
    return this.handEndOverlayStepIndex() < scoringCount
      ? HandEndOverlayStepKind.Scoring
      : HandEndOverlayStepKind.Settlement;
  });

  readonly handEndOverlayScoringStep = computed(() => {
    if (this.handEndOverlayStepKindForIndex() !== HandEndOverlayStepKind.Scoring) {
      return undefined;
    }
    const handEnd = this.endedHandEnd();
    if (handEnd?.kind === HandEndKind.Ryuukyoku) {
      return undefined;
    }
    return this.handEndAgariScoringSteps()[this.handEndOverlayStepIndex()];
  });

  readonly handEndOverlayStepCount = computed((): number => {
    const handEnd = this.endedHandEnd();
    if (handEnd === undefined) {
      return 0;
    }
    if (handEnd.kind === HandEndKind.Ryuukyoku) {
      return 2;
    }
    return this.handEndAgariScoringSteps().length + 1;
  });

  readonly handEndOverlayStepHumanIndex = computed(() => this.handEndOverlayStepIndex() + 1);

  hasSelfDismissedHandEnd(): boolean {
    const review = this.handEndReview();
    const selfSeat = this.shownMatchHand()?.selfOriginalSeat;
    if (review === undefined || selfSeat === undefined) {
      return false;
    }
    return review.dismissedOriginalSeats.includes(selfSeat);
  }

  formatScoreDelta(delta: number): string {
    if (delta > 0) {
      return `+${delta}`;
    }
    return String(delta);
  }

  formatScorePoints(score: number): string {
    return score.toLocaleString('en-US');
  }

  getDisplayNameForOriginalSeat(originalSeat: OriginalSeat): string {
    const seat = this.occupiedSnapshotSeats().find(
      (entry) => entry.player.originalSeat === originalSeat,
    );
    return seat?.player.displayName ?? originalSeat;
  }

  /** Round seat wind prefix plus Firestore display name, e.g. `(E) Foobar`. */
  getHandEndSeatPrefixedDisplayName(originalSeat: OriginalSeat): string {
    const displayName = this.getDisplayNameForOriginalSeat(originalSeat);
    const matchHand = this.shownMatchHand();
    if (matchHand === undefined) {
      return displayName;
    }
    const seatWind = getSeatWindForOriginalSeat(originalSeat, matchHand.kyoku.dealerOriginalSeat);
    return `(${getWindCompassLetter(seatWind)}) ${displayName}`;
  }

  readonly handEndNetSeatsInRoundOrder = computed((): readonly OccupiedSnapshotSeatState[] => {
    const byOriginalSeat = new Map(
      this.occupiedSnapshotSeats().map((seat) => [seat.player.originalSeat, seat] as const),
    );
    const ordered: OccupiedSnapshotSeatState[] = [];
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const seat = byOriginalSeat.get(originalSeat);
      if (seat !== undefined) {
        ordered.push(seat);
      }
    }
    return ordered;
  });

  getHandEndPaymentPartyDisplayLabel(party: HandEndPaymentParty): string {
    if (party === HandEndPaymentParticipant.Bank) {
      return 'Table';
    }
    return this.getHandEndSeatPrefixedDisplayName(party);
  }

  getSeatScoreBeforeForOriginalSeat(originalSeat: OriginalSeat, scoreAfter: number): number {
    return scoreAfter - this.getSeatScoreDeltaForOriginalSeat(originalSeat);
  }

  getEndedKyokuDoraIndicatorTileIds(): readonly TileId[] {
    const matchHand = this.shownMatchHand();
    if (matchHand === undefined || matchHand.kyoku.phase !== KyokuTurnPhase.Ended) {
      return [];
    }
    return matchHand.kyoku.doraIndicatorTileIds;
  }

  getEndedKyokuUraIndicatorTileIds(): readonly TileId[] {
    const matchHand = this.shownMatchHand();
    if (matchHand === undefined || matchHand.kyoku.phase !== KyokuTurnPhase.Ended) {
      return [];
    }
    return matchHand.kyoku.uraIndicatorTileIds;
  }

  getSeatScoreDeltaForOriginalSeat(originalSeat: OriginalSeat): number {
    const handEnd = this.endedHandEnd();
    if (handEnd === undefined) {
      return 0;
    }
    return handEnd.scoreDeltas[originalSeatOrdinal(originalSeat)];
  }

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
        action.kind === GameActionKind.Ron ||
        action.kind === GameActionKind.Pon ||
        action.kind === GameActionKind.Chi ||
        action.kind === GameActionKind.Daiminkan,
    );
    const hasRealCallOption = actions.some(
      (action) =>
        action.kind === GameActionKind.Ron ||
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
  readonly canDeclareRiichi = computed((): boolean => {
    const matchHand = this.shownMatchHand();
    if (matchHand === undefined || matchHand.kyoku.phase !== KyokuTurnPhase.Discard) {
      return false;
    }
    if (matchHand.kyoku.turnOriginalSeat !== matchHand.selfOriginalSeat) {
      return false;
    }
    return matchHand.legalActions.some((action) => action.kind === GameActionKind.Riichi);
  });

  readonly tsumoAction = computed((): GameAction | undefined => {
    const matchHand = this.shownMatchHand();
    if (matchHand === undefined || matchHand.kyoku.phase !== KyokuTurnPhase.Discard) {
      return undefined;
    }
    if (matchHand.kyoku.turnOriginalSeat !== matchHand.selfOriginalSeat) {
      return undefined;
    }
    return matchHand.legalActions.find((action) => action.kind === GameActionKind.Tsumo);
  });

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
      const show = this.showHandEndOverlay();
      const handEnd = this.endedHandEnd();
      if (!show || handEnd === undefined) {
        this.handEndOverlayResetKey = undefined;
        return;
      }
      const resetKey = this.getHandEndOverlayResetKey(handEnd);
      if (resetKey !== this.handEndOverlayResetKey) {
        this.handEndOverlayResetKey = resetKey;
        this.handEndOverlayStepIndex.set(0);
      }
    });

    effect(() => {
      const link = this.room.roomLink();
      if (
        link.kind !== RoomLinkKind.Linked ||
        link.hand.kind !== HandViewKind.Shown ||
        link.hand.snapshot.hand.kind !== MatchSnapshotHandKind.Shown ||
        !link.hand.snapshot.hand.legalActions.some(
          (action) => action.kind === GameActionKind.Riichi,
        )
      ) {
        this.room.setRiichiArmed(false);
      }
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

  onWinAction(action: GameAction): void {
    this.room.submitGameAction(action);
  }

  onToggleRiichi(): void {
    this.room.setRiichiArmed(!this.room.isRiichiArmed());
    this.tableBridge.pushRoomLink(this.room.roomLink());
  }

  private getHandEndOverlayResetKey(handEnd: HandEnd): string {
    if (handEnd.kind === HandEndKind.Ryuukyoku) {
      return `ryuukyoku:${handEnd.tenpaiSeats.join(',')}`;
    }
    if (handEnd.kind === HandEndKind.Tsumo) {
      return `tsumo:${handEnd.winner}`;
    }
    const extra = handEnd.additionalRonWinners?.map((entry) => entry.winner).join(',') ?? '';
    return `ron:${handEnd.loser}:${handEnd.winner}:${extra}`;
  }

  isHandEndOverlayOnLastStep(): boolean {
    return this.handEndOverlayStepIndex() >= this.handEndOverlayStepCount() - 1;
  }

  getHandEndOverlayAdvanceLabel(): string {
    if (this.isHandEndOverlayOnLastStep()) {
      return this.isMatchEndOverlay() ? 'Continue to room' : 'Continue';
    }
    return 'Next';
  }

  onAdvanceHandEndOverlay(): void {
    if (this.hasSelfDismissedHandEnd()) {
      return;
    }
    if (this.isHandEndOverlayOnLastStep()) {
      this.room.dismissHandEnd();
      return;
    }
    this.handEndOverlayStepIndex.update((step) => step + 1);
  }

  onDismissHandEnd(): void {
    this.room.dismissHandEnd();
  }
}
