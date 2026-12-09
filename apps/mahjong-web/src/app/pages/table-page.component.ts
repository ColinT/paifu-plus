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
import {
  GameActionKind,
  KyokuTurnPhase,
  MatchGamePhase,
  MatchSnapshotHandKind,
  type GameAction,
  type MatchSnapshotHandShown,
} from '@paifu/game-protocol';
import { GameRoomSessionService } from '../core/game-room-session.service';
import { GameTableBridge } from '../core/game-table-bridge';
import { HandViewKind, RoomLinkKind } from '../core/game-room-link-state';
import {
  getClaimActionDisplayLabel,
  getClaimActionTrackKey,
} from '../core/get-claim-action-display-label';
import {
  getTableOpenMeldTowardSeatAlignmentPresetButtonLabel,
  getTableOpenMeldTowardSeatAlignmentPresetForAlignment,
  getTableOpenMeldTowardSeatEdgeAlignment,
  getTableOpenMeldTuningValues,
  setTableOpenMeldTowardSeatEdgeAlignment,
  setTableOpenMeldTuningValues,
  TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS,
  TableOpenMeldTuningKey,
  type TableOpenMeldTowardSeatAlignmentPreset,
} from '@paifu/playcanvas-table';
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

  readonly shownMatchHand = computed((): MatchSnapshotHandShown | undefined => {
    const link = this.room.roomLink();
    if (link.kind !== RoomLinkKind.Linked || link.hand.kind !== HandViewKind.Shown) {
      return undefined;
    }
    const matchHand = link.hand.snapshot.hand;
    return matchHand.kind === MatchSnapshotHandKind.Shown ? matchHand : undefined;
  });

  readonly claimWindowActions = computed((): readonly GameAction[] => {
    const matchHand = this.shownMatchHand();
    if (matchHand === undefined || matchHand.kyoku.phase !== KyokuTurnPhase.ClaimWindow) {
      return [];
    }
    return matchHand.legalActions.filter(
      (action) =>
        action.kind === GameActionKind.Pass ||
        action.kind === GameActionKind.Pon ||
        action.kind === GameActionKind.Chi,
    );
  });

  readonly claimActionLabel = getClaimActionDisplayLabel;
  readonly claimActionTrackKey = getClaimActionTrackKey;

  readonly openMeldAlongPlayerRight = signal(
    getTableOpenMeldTuningValues()[TableOpenMeldTuningKey.AlongPlayerRight],
  );
  readonly openMeldAlongTowardSeat = signal(
    getTableOpenMeldTuningValues()[TableOpenMeldTuningKey.AlongTowardSeat],
  );

  readonly openMeldAlignmentPresets = TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS;
  readonly openMeldAlignmentPresetButtonLabel =
    getTableOpenMeldTowardSeatAlignmentPresetButtonLabel;
  private readonly openMeldTowardSeatAlignmentRevision = signal(0);
  readonly openMeldTowardSeatAlignmentLabel = computed(() => {
    this.openMeldTowardSeatAlignmentRevision();
    const alignment = getTableOpenMeldTowardSeatEdgeAlignment();
    const preset = getTableOpenMeldTowardSeatAlignmentPresetForAlignment(alignment);
    if (preset === undefined) {
      return 'Unknown alignment';
    }
    return getTableOpenMeldTowardSeatAlignmentPresetButtonLabel(preset);
  });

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
    this.room.submitClaimAction(action);
  }

  isOpenMeldAlignmentPresetActive(preset: TableOpenMeldTowardSeatAlignmentPreset): boolean {
    const current = getTableOpenMeldTowardSeatEdgeAlignment();
    return current.faceUp === preset.faceUp && current.calledInPlane === preset.calledInPlane;
  }

  onOpenMeldAlignmentPreset(preset: TableOpenMeldTowardSeatAlignmentPreset): void {
    setTableOpenMeldTowardSeatEdgeAlignment({
      faceUp: preset.faceUp,
      calledInPlane: preset.calledInPlane,
    });
    this.openMeldTowardSeatAlignmentRevision.update((revision) => revision + 1);
    this.tableBridge.refreshTableViewModel();
  }

  onOpenMeldAlongPlayerRightInput(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    const value = Number(input.value);
    this.openMeldAlongPlayerRight.set(value);
    setTableOpenMeldTuningValues({ [TableOpenMeldTuningKey.AlongPlayerRight]: value });
    this.tableBridge.refreshTableViewModel();
  }

  onOpenMeldAlongTowardSeatInput(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    const value = Number(input.value);
    this.openMeldAlongTowardSeat.set(value);
    setTableOpenMeldTuningValues({ [TableOpenMeldTuningKey.AlongTowardSeat]: value });
    this.tableBridge.refreshTableViewModel();
  }
}
