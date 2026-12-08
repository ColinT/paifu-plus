/** Tag on in-memory {@link KyokuEvent} log entries (not wire JSON yet). */
export enum KyokuEventKind {
  Deal = 'deal',
  PlayerAction = 'playerAction',
  HandEnd = 'handEnd',
  DoraRevealed = 'doraRevealed',
  UraRevealed = 'uraRevealed',
  AbortiveDraw = 'abortiveDraw',
}

export enum AbortiveDrawKind {
  Kyuushu = 'kyuushu',
  Suufonrenda = 'suufonrenda',
  FourKans = 'fourKans',
  Suuchariichi = 'suuchariichi',
}
