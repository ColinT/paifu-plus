/** Lobby room wire seat index (0-based); not a match {@link OriginalSeat} or wind. */
export function getLobbyChairDisplayLabel(lobbyChairIndex: number): string {
  return `Chair ${lobbyChairIndex + 1}`;
}
