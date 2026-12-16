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
  phase: OpponentTedashiGapPhase;
  phaseElapsedSeconds: number;
};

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

export function getSeatHandLayoutPlacement(
  gapAnimation: OpponentTedashiGapAnimation | undefined,
  concealedTileCount: number,
): SeatHandLayoutPlacement {
  if (gapAnimation?.phase === OpponentTedashiGapPhase.Hold) {
    return { kind: SeatHandLayoutKind.TedashiHold, gapAnimation };
  }
  return { kind: SeatHandLayoutKind.Normal, concealedTileCount };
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