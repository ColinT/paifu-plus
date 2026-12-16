import type { Entity, Vec3 } from 'playcanvas';
import type { OriginalSeat } from '@paifu/game-protocol';
import { type Observable, Subject } from 'rxjs';
import { getTedashiPhantomGapSlotIndex } from './get-tedashi-phantom-gap-slot-index.js';
import {
  OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS,
  OPPONENT_HAND_TEDASHI_GAP_HOLD_SECONDS,
} from './opponent-hand-discard-animation-tuning.js';
import type { OpponentDiscardFlyIn } from './opponent-discard-fly-in.js';
import {
  getIsTsumoLayoutForSeatHand,
  OpponentTedashiGapPhase,
  type OpponentTedashiGapAnimation,
} from './opponent-seat-hand-tedashi-gap-layout.js';
import type { PlayCanvasApplicationUpdateObservable } from './playcanvas-application-update-observable.js';
import { getCompassSeatWorldPosition } from './table-world-layout.js';
import type { TableSeatConcealedSlot } from './table-seat-concealed-slot.js';
import type { TableSeatView } from './table-view-model.js';
import type { TileMoveAnimator } from './tile-move-animator.js';
import {
  OpponentTedashiGapPhaseChangeKind,
  type OpponentTedashiGapPhaseChange,
} from './opponent-tedashi-gap-phase-change.js';

/**
 * Opponent tedashi phantom-gap timing and collapse tweens (per-frame).
 * Snapshot-driven tile sync and layout live in {@link createTableSeatHands} via
 * {@link getOpponentSeatHandSnapshotLayout}.
 */

type SeatHandPreviousSnapshot = {
  concealedCount: number;
  discardCount: number;
};

type OpponentSeatHandTedashiGapAnimationsDependencies = {
  readonly applicationUpdate: PlayCanvasApplicationUpdateObservable;
  readonly tileMoveAnimator: TileMoveAnimator;
  readonly getDiscardFlyFromLocalPosition: (
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    layoutSlotIndex: number,
    layoutSlotCount: number,
    isTsumoLayout: boolean,
    normalHandSize: number,
  ) => Vec3;
  readonly getHandTileLocalPositionForNormalLayout: (
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    concealedTileIndex: number,
    concealedTileCount: number,
    isTsumoLayout: boolean,
    normalHandSize: number,
  ) => Vec3;
  readonly getPoolSlotEntity: (originalSeat: OriginalSeat, slotIndex: number) => Entity | undefined;
};

export type OpponentSeatHandTedashiGapAnimations = {
  readonly gapPhaseChanges$: Observable<OpponentTedashiGapPhaseChange>;
  readonly getGapAnimation: (originalSeat: OriginalSeat) => OpponentTedashiGapAnimation | undefined;
  readonly clearSeat: (originalSeat: OriginalSeat) => void;
  readonly setSeatsForGapAnimation: (seats: readonly TableSeatView[]) => void;
  readonly tryCreateDiscardFlyInOnOpponentDiscard: (options: {
    readonly seat: TableSeatView;
    readonly previous: SeatHandPreviousSnapshot;
    readonly normalHandSize: number;
    readonly openMeldTileCount: number;
    readonly opponentTedashiAnimationSeed: string;
  }) => OpponentDiscardFlyIn | undefined;
  readonly destroy: () => void;
};

export function createOpponentSeatHandTedashiGapAnimations(
  dependencies: OpponentSeatHandTedashiGapAnimationsDependencies,
): OpponentSeatHandTedashiGapAnimations {
  const tedashiGapBySeat = new Map<OriginalSeat, OpponentTedashiGapAnimation>();
  const seatsForGapAnimation = new Map<OriginalSeat, TableSeatView>();
  const gapPhaseChangeSubject = new Subject<OpponentTedashiGapPhaseChange>();

  function emitGapPhaseChange(change: OpponentTedashiGapPhaseChange): void {
    gapPhaseChangeSubject.next(change);
  }

  function setGapPhase(
    originalSeat: OriginalSeat,
    gapAnimation: OpponentTedashiGapAnimation,
    phase: OpponentTedashiGapPhase,
  ): void {
    gapAnimation.phase = phase;
    gapAnimation.phaseElapsedSeconds = 0;
    emitGapPhaseChange({
      kind: OpponentTedashiGapPhaseChangeKind.Phase,
      originalSeat,
      phase,
      gapAnimation,
    });
  }

  function clearGapAnimationForSeat(originalSeat: OriginalSeat): void {
    if (!tedashiGapBySeat.delete(originalSeat)) {
      return;
    }
    emitGapPhaseChange({
      kind: OpponentTedashiGapPhaseChangeKind.Cleared,
      originalSeat,
    });
  }

  function startTedashiGapCollapse(
    originalSeat: OriginalSeat,
    gapAnimation: OpponentTedashiGapAnimation,
    seat: TableSeatView,
    seatPosition: Vec3,
    concealedHand: readonly TableSeatConcealedSlot[],
  ): void {
    setGapPhase(originalSeat, gapAnimation, OpponentTedashiGapPhase.Collapse);
    const isTsumoLayout = getIsTsumoLayoutForSeatHand(
      gapAnimation.finalSlotCount,
      gapAnimation.openMeldTileCount,
      gapAnimation.normalHandSize,
      seat.isAwaitingDiscardAfterCall,
    );
    concealedHand.forEach((_concealedSlot, concealedTileIndex) => {
      const entity = dependencies.getPoolSlotEntity(originalSeat, concealedTileIndex);
      if (entity === undefined || !entity.enabled) {
        return;
      }
      const collapseTarget = dependencies.getHandTileLocalPositionForNormalLayout(
        originalSeat,
        seatPosition,
        concealedTileIndex,
        concealedHand.length,
        isTsumoLayout,
        gapAnimation.normalHandSize,
      );
      dependencies.tileMoveAnimator.animateEntityTo(
        entity,
        collapseTarget,
        OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS,
      );
    });
  }

  function updateTedashiGapAnimations(deltaTimeSeconds: number): void {
    for (const [originalSeat, gapAnimation] of [...tedashiGapBySeat]) {
      gapAnimation.phaseElapsedSeconds += deltaTimeSeconds;
      if (gapAnimation.phase === OpponentTedashiGapPhase.Hold) {
        if (gapAnimation.phaseElapsedSeconds < OPPONENT_HAND_TEDASHI_GAP_HOLD_SECONDS) {
          continue;
        }
        const seat = seatsForGapAnimation.get(originalSeat);
        if (seat === undefined) {
          clearGapAnimationForSeat(originalSeat);
          continue;
        }
        const seatPosition = getCompassSeatWorldPosition(originalSeat);
        startTedashiGapCollapse(originalSeat, gapAnimation, seat, seatPosition, seat.concealedHand);
        continue;
      }
      if (gapAnimation.phaseElapsedSeconds >= OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS) {
        clearGapAnimationForSeat(originalSeat);
      }
    }
  }

  const applicationUpdateSubscription =
    dependencies.applicationUpdate.subscribe(updateTedashiGapAnimations);

  function tryCreateDiscardFlyInOnOpponentDiscard(options: {
    readonly seat: TableSeatView;
    readonly previous: SeatHandPreviousSnapshot;
    readonly normalHandSize: number;
    readonly openMeldTileCount: number;
    readonly opponentTedashiAnimationSeed: string;
  }): OpponentDiscardFlyIn | undefined {
    const seat = options.seat;
    const originalSeat = seat.originalSeat;
    const concealedTileCount = seat.concealedHand.length;
    const discardCount = seat.discards.length;
    if (tedashiGapBySeat.get(originalSeat) !== undefined) {
      return undefined;
    }
    const isOpponentDiscard =
      discardCount === options.previous.discardCount + 1 &&
      concealedTileCount === options.previous.concealedCount - 1;
    if (!isOpponentDiscard) {
      return undefined;
    }

    const latestDiscard = seat.discards[discardCount - 1];
    if (latestDiscard === undefined) {
      return undefined;
    }

    const concealedCountBeforeDiscard = options.previous.concealedCount;
    const hadTsumoLayout = getIsTsumoLayoutForSeatHand(
      concealedCountBeforeDiscard,
      options.openMeldTileCount,
      options.normalHandSize,
      seat.isAwaitingDiscardAfterCall,
    );
    const seatPosition = getCompassSeatWorldPosition(originalSeat);

    if (latestDiscard.isTsumogiri) {
      const tsumoLayoutSlotIndex = concealedCountBeforeDiscard - 1;
      return {
        originalSeat,
        discardIndex: discardCount - 1,
        fromLocalPosition: dependencies.getDiscardFlyFromLocalPosition(
          originalSeat,
          seatPosition,
          tsumoLayoutSlotIndex,
          concealedCountBeforeDiscard,
          hadTsumoLayout,
          options.normalHandSize,
        ),
      };
    }

    const gapSlotIndex = getTedashiPhantomGapSlotIndex(
      options.opponentTedashiAnimationSeed,
      originalSeat,
      discardCount - 1,
      concealedCountBeforeDiscard,
    );
    const gapAnimation: OpponentTedashiGapAnimation = {
      gapSlotIndex,
      displaySlotCount: concealedCountBeforeDiscard,
      finalSlotCount: concealedTileCount,
      normalHandSize: options.normalHandSize,
      openMeldTileCount: options.openMeldTileCount,
      isTsumoLayout: hadTsumoLayout,
      phase: OpponentTedashiGapPhase.Hold,
      phaseElapsedSeconds: 0,
    };
    tedashiGapBySeat.set(originalSeat, gapAnimation);
    setGapPhase(originalSeat, gapAnimation, OpponentTedashiGapPhase.Hold);
    return {
      originalSeat,
      discardIndex: discardCount - 1,
      fromLocalPosition: dependencies.getDiscardFlyFromLocalPosition(
        originalSeat,
        seatPosition,
        gapSlotIndex,
        concealedCountBeforeDiscard,
        hadTsumoLayout,
        options.normalHandSize,
      ),
    };
  }

  return {
    gapPhaseChanges$: gapPhaseChangeSubject.asObservable(),
    getGapAnimation: (originalSeat) => tedashiGapBySeat.get(originalSeat),
    clearSeat: (originalSeat) => {
      clearGapAnimationForSeat(originalSeat);
    },
    setSeatsForGapAnimation: (seats) => {
      seatsForGapAnimation.clear();
      for (const seat of seats) {
        if (seat.isOccupied && !seat.isSelfSeat) {
          seatsForGapAnimation.set(seat.originalSeat, seat);
        }
      }
    },
    tryCreateDiscardFlyInOnOpponentDiscard,
    destroy: () => {
      applicationUpdateSubscription.unsubscribe();
      gapPhaseChangeSubject.complete();
      tedashiGapBySeat.clear();
      seatsForGapAnimation.clear();
    },
  };
}