export enum HandEndOverlayStepKind {
  /** Winning hand, yaku, and dora indicators — or exhaustive-draw summary. */
  Scoring = 'scoring',
  /** Payments, net deltas, and optional match-end bonuses. */
  Settlement = 'settlement',
}
