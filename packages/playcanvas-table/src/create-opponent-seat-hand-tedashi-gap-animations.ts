import type { Entity, Vec3 } from 'playcanvas';
import type { OriginalSeat } from '@paifu/game-protocol';
import { Subscription, timer } from 'rxjs';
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
import { getCompassSeatWorldPosition } from './table-world-layout.js';
import type { TableSeatConcealedSlot } from './table-seat-concealed-slot.js';
import type { TableSeatView } from './table-view-model.js';
import type { TileMoveAnimator } from './tile-move-animator.js';

type SeatHandPreviousSnapshot = {
  concealedCount: number;
  discardCount: number;
};

type OpponentSeatHandTedashiGapAnimationsDependencies = {
  readonly tileMoveAnimator: TileMoveAnimator;
  readonly getDiscardFlyFromLocalPosition: (
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    layoutSlotIndex: number,
    layoutSlotCount: number,
    isTsumoLayout: boolean,
    normalHandSize: number,
  ) => Vec3;
  readonly getHandTileLocalPosition: (
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    concealedTileIndex: number,
    concealedTileCount: number,
    gapAnimation: OpponentTedashiGapAnimation | undefined,
    isTsumoLayout: boolean,
    normalHandSize: number,
  ) => Vec3;
  readonly getPoolSlotEntity: (originalSeat: OriginalSeat, slotIndex: number) => Entity | undefined;
};

export type OpponentSeatHandTedashiGapAnimations = {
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
  const scheduledBySeat = new Map<OriginalSeat, Subscription>();

  function cancelScheduledPhases(originalSeat: OriginalSeat): void {
    scheduledBySeat.get(originalSeat)?.unsubscribe();
    scheduledBySeat.delete(originalSeat);
  }

  function startTedashiGapCollapse(
    originalSeat: OriginalSeat,
    gapAnimation: OpponentTedashiGapAnimation,
    seat: TableSeatView,
    seatPosition: Vec3,
    concealedHand: readonly TableSeatConcealedSlot[],
  ): void {
    gapAnimation.phase = OpponentTedashiGapPhase.Collapse;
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
      const collapseTarget = dependencies.getHandTileLocalPosition(
        originalSeat,
        seatPosition,
        concealedTileIndex,
        concealedHand.length,
        undefined,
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

  function scheduleGapPhases(originalSeat: OriginalSeat, gapAnimation: OpponentTedashiGapAnimation): void {
    cancelScheduledPhases(originalSeat);
    const holdSubscription = timer(OPPONENT_HAND_TEDASHI_GAP_HOLD_SECONDS * 1000).subscribe(() => {
      if (tedashiGapBySeat.get(originalSeat) !== gapAnimation) {
        return;
      }
      const seat = seatsForGapAnimation.get(originalSeat);
      if (seat === undefined) {
        cancelScheduledPhases(originalSeat);
        tedashiGapBySeat.delete(originalSeat);
        return;
      }
      const seatPosition = getCompassSeatWorldPosition(originalSeat);
      startTedashiGapCollapse(originalSeat, gapAnimation, seat, seatPosition, seat.concealedHand);
      const collapseSubscription = timer(OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS * 1000).subscribe(
        () => {
          if (tedashiGapBySeat.get(originalSeat) === gapAnimation) {
            tedashiGapBySeat.delete(originalSeat);
          }
          cancelScheduledPhases(originalSeat);
        },
      );
      scheduledBySeat.set(originalSeat, collapseSubscription);
    });
    scheduledBySeat.set(originalSeat, holdSubscription);
  }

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
    };
    tedashiGapBySeat.set(originalSeat, gapAnimation);
    scheduleGapPhases(originalSeat, gapAnimation);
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
    getGapAnimation: (originalSeat) => tedashiGapBySeat.get(originalSeat),
    clearSeat: (originalSeat) => {
      cancelScheduledPhases(originalSeat);
      tedashiGapBySeat.delete(originalSeat);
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
      for (const subscription of scheduledBySeat.values()) {
        subscription.unsubscribe();
      }
      scheduledBySeat.clear();
      tedashiGapBySeat.clear();
      seatsForGapAnimation.clear();
    },
  };
}