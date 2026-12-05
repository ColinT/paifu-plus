/** Authoritative match lifecycle (wire + domain). */
export enum MatchGamePhase {
  Waiting = 'waiting',
  Playing = 'playing',
  HandEnd = 'hand_end',
}

export const MATCH_GAME_PHASE_VALUES: ReadonlySet<string> = new Set([
  MatchGamePhase.Waiting,
  MatchGamePhase.Playing,
  MatchGamePhase.HandEnd,
]);
