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

export function getIsTsumoLayoutForSeatHand(
  layoutSlotCount: number,
  openMeldTileCount: number,
  normalHandSize: number,
  isAwaitingDiscardAfterCall: boolean,
): boolean {
  return layoutSlotCount + openMeldTileCount >= normalHandSize && !isAwaitingDiscardAfterCall;
}

export function getOpponentSeatHandLayoutSlotIndexForConcealedTile(
  concealedTileIndex: number,
  gapAnimation: OpponentTedashiGapAnimation | undefined,
): number {
  if (gapAnimation === undefined || gapAnimation.phase !== OpponentTedashiGapPhase.Hold) {
    return concealedTileIndex;
  }
  if (concealedTileIndex < gapAnimation.gapSlotIndex) {
    return concealedTileIndex;
  }
  return concealedTileIndex + 1;
}

export function getOpponentSeatHandLayoutSlotCount(
  concealedTileCount: number,
  gapAnimation: OpponentTedashiGapAnimation | undefined,
): number {
  if (gapAnimation === undefined) {
    return concealedTileCount;
  }
  if (gapAnimation.phase === OpponentTedashiGapPhase.Hold) {
    return gapAnimation.displaySlotCount;
  }
  return gapAnimation.finalSlotCount;
}

/** Gap animation mid-collapse is omitted from layout so tiles stay on pre-collapse targets. */
export function getActiveOpponentTedashiGapAnimation(
  gapAnimation: OpponentTedashiGapAnimation | undefined,
): OpponentTedashiGapAnimation | undefined {
  if (gapAnimation?.phase === OpponentTedashiGapPhase.Collapse) {
    return undefined;
  }
  return gapAnimation;
}
