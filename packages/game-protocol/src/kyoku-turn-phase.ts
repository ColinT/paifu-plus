/** In-hand turn lifecycle on `match_snapshot.kyoku.phase`. */
export enum KyokuTurnPhase {
  Waiting = 'waiting',
  Draw = 'draw',
  Discard = 'discard',
  ClaimWindow = 'claim_window',
  Ended = 'ended',
}

export const KYOKU_TURN_PHASE_VALUES: ReadonlySet<string> = new Set(
  Object.values(KyokuTurnPhase) as string[],
);
