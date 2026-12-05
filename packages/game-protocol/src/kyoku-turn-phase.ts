/** In-hand turn lifecycle on `match_snapshot.kyoku.phase`. */
export enum KyokuTurnPhase {
  Waiting = 'waiting',
  Draw = 'draw',
  Discard = 'discard',
  ClaimWindow = 'claim_window',
  /** Wall exhausted; seats declare tenpai or noten in turn order before scoring. */
  ExhaustiveDraw = 'exhaustive_draw',
  Ended = 'ended',
}
