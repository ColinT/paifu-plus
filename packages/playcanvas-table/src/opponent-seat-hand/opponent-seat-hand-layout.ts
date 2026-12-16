import {
  OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS,
  OPPONENT_HAND_TEDASHI_GAP_HOLD_SECONDS,
} from './opponent-hand-discard-animation-tuning.js';

export enum OpponentTedashiGapPhase {
  Hold = 'hold',
  Collapse = 'collapse',
}

export type OpponentTedashiGapAnimation = {
  readonly gapSlotIndex: number;
  readonly displaySlotCount: number;
  readonly finalSlotCount: number;
  readonly normalHandSize: number;
  readonly openMeldTileCount: number;
  readonly isTsumoLayout: boolean;
  readonly gapStartedAtSeconds: number;
};

export function getOpponentTedashiGapPhase(
  gapAnimation: OpponentTedashiGapAnimation,
  nowSeconds: number,
): OpponentTedashiGapPhase | undefined {
  const elapsedSeconds = nowSeconds - gapAnimation.gapStartedAtSeconds;
  if (elapsedSeconds < OPPONENT_HAND_TEDASHI_GAP_HOLD_SECONDS) {
    return OpponentTedashiGapPhase.Hold;
  }
  if (
    elapsedSeconds <
    OPPONENT_HAND_TEDASHI_GAP_HOLD_SECONDS + OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS
  ) {
    return OpponentTedashiGapPhase.Collapse;
  }
  return undefined;
}

export enum SeatHandLayoutKind {
  Normal = 'normal',
  TedashiHold = 'tedashi_hold',
}

export type SeatHandLayoutPlacement =
  | { readonly kind: SeatHandLayoutKind.Normal; readonly concealedTileCount: number }
  | {
      readonly kind: SeatHandLayoutKind.TedashiHold;
      readonly gapAnimation: OpponentTedashiGapAnimation;
    };

export function getSeatHandLayoutPlacementForActiveGap(
  gapAnimation: OpponentTedashiGapAnimation,
  concealedTileCount: number,
  nowSeconds: number,
): SeatHandLayoutPlacement {
  const phase = getOpponentTedashiGapPhase(gapAnimation, nowSeconds);
  if (phase === OpponentTedashiGapPhase.Hold) {
    return { kind: SeatHandLayoutKind.TedashiHold, gapAnimation };
  }
  return { kind: SeatHandLayoutKind.Normal, concealedTileCount };
}

export type OpponentSeatHandSnapshotLayout = {
  readonly placement: SeatHandLayoutPlacement;
  readonly isTsumoLayoutForPlacement: boolean;
  readonly isGapCollapseInProgress: boolean;
};

export function getOpponentSeatHandSnapshotLayout(options: {
  readonly gapAnimation: OpponentTedashiGapAnimation | undefined;
  readonly nowSeconds: number;
  readonly concealedTileCount: number;
  readonly openMeldTileCount: number;
  readonly normalHandSize: number;
  readonly isAwaitingDiscardAfterCall: boolean;
}): OpponentSeatHandSnapshotLayout {
  let placement: SeatHandLayoutPlacement;
  if (options.gapAnimation === undefined) {
    placement = {
      kind: SeatHandLayoutKind.Normal,
      concealedTileCount: options.concealedTileCount,
    };
  } else {
    placement = getSeatHandLayoutPlacementForActiveGap(
      options.gapAnimation,
      options.concealedTileCount,
      options.nowSeconds,
    );
  }
  const layoutIsTsumo = getIsTsumoLayoutForSeatHand(
    options.concealedTileCount,
    options.openMeldTileCount,
    options.normalHandSize,
    options.isAwaitingDiscardAfterCall,
  );
  let isTsumoLayoutForPlacement: boolean;
  if (placement.kind === SeatHandLayoutKind.TedashiHold) {
    isTsumoLayoutForPlacement = placement.gapAnimation.isTsumoLayout;
  } else {
    isTsumoLayoutForPlacement = layoutIsTsumo;
  }
  let isGapCollapseInProgress: boolean;
  if (options.gapAnimation === undefined) {
    isGapCollapseInProgress = false;
  } else {
    isGapCollapseInProgress =
      getOpponentTedashiGapPhase(options.gapAnimation, options.nowSeconds) ===
      OpponentTedashiGapPhase.Collapse;
  }
  return {
    placement,
    isTsumoLayoutForPlacement,
    isGapCollapseInProgress,
  };
}

export function getIsTsumoLayoutForSeatHand(
  layoutSlotCount: number,
  openMeldTileCount: number,
  normalHandSize: number,
  isAwaitingDiscardAfterCall: boolean,
): boolean {
  return layoutSlotCount + openMeldTileCount >= normalHandSize && !isAwaitingDiscardAfterCall;
}

/** Layout index while the phantom gap is held open (caller must pass a hold-phase animation). */
export function getOpponentSeatHandLayoutSlotIndexForTedashiHold(
  concealedTileIndex: number,
  holdGapAnimation: OpponentTedashiGapAnimation,
): number {
  if (concealedTileIndex < holdGapAnimation.gapSlotIndex) {
    return concealedTileIndex;
  }
  return concealedTileIndex + 1;
}
