import type { Entity, Vec3 } from 'playcanvas';
import type { OriginalSeat } from '@paifu/game-protocol';
import { Subject } from 'rxjs';
import {
  afterAnimationElapsed,
  type AnimationClock,
  isAnimationScheduleCancelledError,
} from '../animation-clock.js';
import { getTedashiPhantomGapSlotIndex } from './get-tedashi-phantom-gap-slot-index.js';
import {
  OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS,
  OPPONENT_HAND_TEDASHI_GAP_HOLD_SECONDS,
} from './opponent-hand-discard-animation-tuning.js';
import {
  OpponentDiscardFlyInCreationKind,
  type OpponentDiscardFlyIn,
  type OpponentDiscardFlyInCreation,
} from './opponent-discard-fly-in.js';
import {
  getIsTsumoLayoutForSeatHand,
  type OpponentTedashiGapAnimation,
} from './opponent-seat-hand-layout.js';
import { getCompassSeatWorldPosition } from '../table-world-layout.js';
import type { TableSeatView } from '../table-view-model.js';
import type { TileMoveAnimator } from '../tile-move-animator.js';

type SeatHandPreviousSnapshot = {
  concealedCount: number;
  discardCount: number;
};

type OpponentTedashiGapAnimationsDependencies = {
  readonly animationClock: AnimationClock;
  readonly tileMoveAnimator: TileMoveAnimator;
  readonly onTedashiGapCleared: (originalSeat: OriginalSeat) => void;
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

export type OpponentTedashiGapAnimations = {
  readonly getGapAnimation: (originalSeat: OriginalSeat) => OpponentTedashiGapAnimation | undefined;
  readonly clearSeat: (originalSeat: OriginalSeat) => void;
  readonly setSeatsForGapAnimation: (seats: readonly TableSeatView[]) => void;
  readonly createOpponentDiscardFlyInOnOpponentDiscard: (options: {
    readonly seat: TableSeatView;
    readonly previous: SeatHandPreviousSnapshot;
    readonly normalHandSize: number;
    readonly openMeldTileCount: number;
    readonly opponentTedashiAnimationSeed: string;
  }) => OpponentDiscardFlyInCreation;
  readonly destroy: () => void;
};

/** Tedashi phantom gap: hold/collapse scheduled on {@link AnimationClock}, collapse via tile tweens. */
export function createOpponentTedashiGapAnimations(
  dependencies: OpponentTedashiGapAnimationsDependencies,
): OpponentTedashiGapAnimations {
  const tedashiGapBySeat = new Map<OriginalSeat, OpponentTedashiGapAnimation>();
  const seatsForGapAnimation = new Map<OriginalSeat, TableSeatView>();
  const cancelSubjectBySeat = new Map<OriginalSeat, Subject<void>>();
  function getCancelObservableForSeat(originalSeat: OriginalSeat) {
    let cancelSubject = cancelSubjectBySeat.get(originalSeat);
    if (cancelSubject === undefined) {
      cancelSubject = new Subject<void>();
      cancelSubjectBySeat.set(originalSeat, cancelSubject);
    }
    return cancelSubject.asObservable();
  }

  function clearGapAnimationForSeat(originalSeat: OriginalSeat): void {
    tedashiGapBySeat.delete(originalSeat);
    const cancelSubject = cancelSubjectBySeat.get(originalSeat);
    if (cancelSubject !== undefined) {
      cancelSubject.next();
      cancelSubject.complete();
      cancelSubjectBySeat.delete(originalSeat);
    }
  }

  function completeGapLifecycleForSeat(originalSeat: OriginalSeat): void {
    tedashiGapBySeat.delete(originalSeat);
    const cancelSubject = cancelSubjectBySeat.get(originalSeat);
    if (cancelSubject !== undefined) {
      cancelSubject.complete();
      cancelSubjectBySeat.delete(originalSeat);
    }
  }

  function startTedashiGapCollapse(originalSeat: OriginalSeat, gapAnimation: OpponentTedashiGapAnimation): void {
    const seat = seatsForGapAnimation.get(originalSeat);
    if (seat === undefined) {
      return;
    }
    const seatPosition = getCompassSeatWorldPosition(originalSeat);
    const isTsumoLayout = getIsTsumoLayoutForSeatHand(
      gapAnimation.finalSlotCount,
      gapAnimation.openMeldTileCount,
      gapAnimation.normalHandSize,
      seat.isAwaitingDiscardAfterCall,
    );
    seat.concealedHand.forEach((_concealedSlot, concealedTileIndex) => {
      const entity = dependencies.getPoolSlotEntity(originalSeat, concealedTileIndex);
      if (entity === undefined || !entity.enabled) {
        return;
      }
      const collapseTarget = dependencies.getHandTileLocalPositionForNormalLayout(
        originalSeat,
        seatPosition,
        concealedTileIndex,
        seat.concealedHand.length,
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

  async function runTedashiGapLifecycle(originalSeat: OriginalSeat): Promise<void> {
    const animationClock$ = dependencies.animationClock.animationClock$;
    const cancel$ = getCancelObservableForSeat(originalSeat);
    try {
      await afterAnimationElapsed(
        animationClock$,
        OPPONENT_HAND_TEDASHI_GAP_HOLD_SECONDS,
        cancel$,
      );
      const gapAnimation = tedashiGapBySeat.get(originalSeat);
      if (gapAnimation === undefined) {
        return;
      }
      startTedashiGapCollapse(originalSeat, gapAnimation);
      await afterAnimationElapsed(
        animationClock$,
        OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS,
        cancel$,
      );
      if (!tedashiGapBySeat.has(originalSeat)) {
        return;
      }
      completeGapLifecycleForSeat(originalSeat);
      dependencies.onTedashiGapCleared(originalSeat);
    } catch (error) {
      if (isAnimationScheduleCancelledError(error)) {
        return;
      }
      throw error;
    }
  }

  function createOpponentDiscardFlyInOnOpponentDiscard(options: {
    readonly seat: TableSeatView;
    readonly previous: SeatHandPreviousSnapshot;
    readonly normalHandSize: number;
    readonly openMeldTileCount: number;
    readonly opponentTedashiAnimationSeed: string;
  }): OpponentDiscardFlyInCreation {
    const seat = options.seat;
    const originalSeat = seat.originalSeat;
    const concealedTileCount = seat.concealedHand.length;
    const discardCount = seat.discards.length;
    if (tedashiGapBySeat.has(originalSeat)) {
      return { kind: OpponentDiscardFlyInCreationKind.NotApplicable };
    }
    const isOpponentDiscard =
      discardCount === options.previous.discardCount + 1 &&
      concealedTileCount === options.previous.concealedCount - 1;
    if (!isOpponentDiscard) {
      return { kind: OpponentDiscardFlyInCreationKind.NotApplicable };
    }

    const latestDiscard = seat.discards[discardCount - 1]!;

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
        kind: OpponentDiscardFlyInCreationKind.Created,
        flyIn: {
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
        },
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
      gapStartedAtSeconds: dependencies.animationClock.getAnimationNowSeconds(),
    };
    tedashiGapBySeat.set(originalSeat, gapAnimation);
    void runTedashiGapLifecycle(originalSeat);
    return {
      kind: OpponentDiscardFlyInCreationKind.Created,
      flyIn: {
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
      },
    };
  }

  return {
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
    createOpponentDiscardFlyInOnOpponentDiscard,
    destroy: () => {
      for (const originalSeat of [...tedashiGapBySeat.keys()]) {
        clearGapAnimationForSeat(originalSeat);
      }
      for (const originalSeat of [...cancelSubjectBySeat.keys()]) {
        clearGapAnimationForSeat(originalSeat);
      }
      tedashiGapBySeat.clear();
      seatsForGapAnimation.clear();
    },
  };
}
