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
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { NgTemplateOutlet } from '@angular/common';
import {
  GameActionKind,
  HandEndKind,
  MatchGamePhase,
  MatchSnapshotHandKind,
  getYakuRomanizedName,
  getSeatWindForOriginalSeat,
  getWindCompassLetter,
  HandEndPaymentParticipant,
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
import { bootTableToLobbyWithMessage } from '../core/boot-table-to-lobby-with-message.js';
import { getUnlinkedErrorMessage, HandViewKind, RoomLinkKind } from '../core/game-room-link-state';
import { LobbyRoomUiStateService } from '../core/lobby-room-ui-state.service.js';
import { getClaimActionTrackKey } from '../core/get-claim-action-track-key';
import { getHandEndPaymentKindLabel } from '../core/get-hand-end-payment-kind-label';
import {
  getHandEndAgariScoringSteps,
  getHandEndAgariWinKindLabel,
} from '../core/get-hand-end-agari-scoring-steps';
import {
  createHiddenHandEndOverlayPagination,
  getHandEndOverlayPaginationState,
  getHandEndOverlayStepIndexFromPagination,
  getHandEndOverlayUserPaginationAfterAdvance,
  type HandEndOverlayPaginationState,
} from '../core/hand-end-overlay-pagination';
import {
  getHandEndOverlaySessionIdentity,
  type HandEndOverlaySessionIdentity,
} from '../core/hand-end-overlay-session-identity';
import { HandEndOverlayStepKind } from '../core/hand-end-overlay-step-kind';
import { getHandEndWinHandSegments } from '../core/get-hand-end-win-hand-segments';
import { HandEndWinHandSegmentKind } from '../core/hand-end-win-hand-segment-kind';
import {
  getMeldPreviewSlotsForGameActionMeldTiles,
  MeldPreviewSlotKind,
} from '../core/meld-preview-slot';
import type { TileId } from '@paifu/tiles';
import {
  getClaimTileFaceBackgroundImageForMeldPreviewTile,
  getClaimTileFaceBackgroundImageForTileId,
} from '../core/get-claim-tile-face-background-image';
import {
  getOpenCallTilePlacementModeForRulesetId,
  getSeatCountForRulesetId,
  OpenCallTilePlacementMode,
} from '@paifu/rulesets';
import { originalSeatOrdinal } from '@paifu/riichi-core';

@Component({
  selector: 'app-table',
  imports: [NgTemplateOutlet],
  providers: [GameTableBridge],
  templateUrl: './table-page.component.html',
  styleUrl: './table-page.component.scss',
})
export class TablePageComponent implements AfterViewInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tableBridge = inject(GameTableBridge);
  private readonly lobbyUiState = inject(LobbyRoomUiStateService);
  readonly room = inject(GameRoomSessionService);

  readonly tableCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('tableCanvas');

  private readonly roomIdFromRoute = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('roomId'))),
    { initialValue: this.route.snapshot.paramMap.get('roomId') },
  );

  readonly roomId = computed(() => this.roomIdFromRoute() ?? '');

  protected readonly handEndKind = HandEndKind;
  protected readonly handEndOverlayStepKind = HandEndOverlayStepKind;
  protected readonly getHandEndAgariWinKindLabel = getHandEndAgariWinKindLabel;
  protected readonly getHandEndPaymentKindLabel = getHandEndPaymentKindLabel;
  protected readonly getYakuRomanizedName = getYakuRomanizedName;
  protected readonly handEndWinHandSegmentKind = HandEndWinHandSegmentKind;
  protected readonly getHandEndWinHandSegments = getHandEndWinHandSegments;
  protected readonly getClaimTileFaceBackgroundImageForTileId =
    getClaimTileFaceBackgroundImageForTileId;
  protected readonly getClaimTileFaceBackgroundImageForMeldPreviewTile =
    getClaimTileFaceBackgroundImageForMeldPreviewTile;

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

  readonly isHandEndOverlayShown = computed(() => {
    const link = this.room.roomLink();
    return (
      link.kind === RoomLinkKind.Linked &&
      link.room.gamePhase === MatchGamePhase.HandEnd &&
      this.endedHandEnd() !== undefined
    );
  });

  readonly isMatchEndOverlay = computed(() => this.handEndReview()?.isMatchEnded === true);

  readonly handEndOverlaySessionIdentity = computed(
    (): HandEndOverlaySessionIdentity | undefined => {
      if (!this.isHandEndOverlayShown()) {
        return undefined;
      }
      const handEnd = this.endedHandEnd();
      if (handEnd === undefined) {
        return undefined;
      }
      return getHandEndOverlaySessionIdentity(handEnd);
    },
  );

  private readonly handEndOverlayUserPagination = signal<HandEndOverlayPaginationState>(
    createHiddenHandEndOverlayPagination(),
  );

  readonly handEndOverlayPagination = computed(() =>
    getHandEndOverlayPaginationState(
      this.handEndOverlaySessionIdentity(),
      this.handEndOverlayUserPagination(),
    ),
  );

  readonly handEndOverlayStepIndex = computed(() =>
    getHandEndOverlayStepIndexFromPagination(this.handEndOverlayPagination()),
  );

  readonly handEndAgariScoringSteps = computed(() => {
    const handEnd = this.endedHandEnd();
    const matchHand = this.shownMatchHand();
    const snapshot = this.shownMatchSnapshot();
    if (handEnd === undefined || matchHand === undefined || snapshot === undefined) {
      return [];
    }
    if (handEnd.kind !== HandEndKind.Tsumo && handEnd.kind !== HandEndKind.Ron) {
      return [];
    }
    const seatCount = getSeatCountForRulesetId(snapshot.rulesetId);
    return getHandEndAgariScoringSteps(
      handEnd,
      matchHand.kyoku.dealerOriginalSeat,
      handEnd.winReveals,
      seatCount,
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

  isHandEndDismissedBySelf(): boolean {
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

  readonly openCallTilePlacementMode = computed(() => {
    const snapshot = this.shownMatchSnapshot();
    if (snapshot === undefined) {
      return OpenCallTilePlacementMode.SeatRelationRotated;
    }
    return getOpenCallTilePlacementModeForRulesetId(snapshot.rulesetId);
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
    const isSomeRealCallOption = actions.some(
      (action) =>
        action.kind === GameActionKind.Ron ||
        action.kind === GameActionKind.Pon ||
        action.kind === GameActionKind.Chi ||
        action.kind === GameActionKind.Daiminkan,
    );
    // Pass is always legal during a claim window, even with nothing to call — don't pop up a
    // choice when passing is the only option.
    if (!isSomeRealCallOption) {
      return [];
    }
    return actions;
  });

  /**
   * Ankan/Kakan are self-declared on the player's own turn (an alternative to discarding), not
   * claimed from another seat's discard — offered whenever legal during `Discard` phase on the
   * self seat, same turn as the discard-tile hand interaction.
   */
  readonly isRiichiDeclarationOffered = computed((): boolean => {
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
  ) {
    return getMeldPreviewSlotsForGameActionMeldTiles(this.getMeldTilesForAction(action));
  }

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
    if (this.isHandEndDismissedBySelf()) {
      return;
    }
    if (this.isHandEndOverlayOnLastStep()) {
      this.room.dismissHandEnd();
      return;
    }
    const sessionIdentity = this.handEndOverlaySessionIdentity();
    if (sessionIdentity === undefined) {
      return;
    }
    this.handEndOverlayUserPagination.set(
      getHandEndOverlayUserPaginationAfterAdvance(
        sessionIdentity,
        this.handEndOverlayUserPagination(),
      ),
    );
  }

  onDismissHandEnd(): void {
    this.room.dismissHandEnd();
  }
}
