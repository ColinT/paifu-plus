export type LobbySeatSnapshot = {
  readonly occupied: boolean;
  readonly isReady: boolean;
};

/** Pre-match lobby configuration: seat layout and start conditions. */
export interface LobbyRuleset {
  readonly id: string;
  readonly displayName: string;
  readonly seatCount: number;
  isReadyToStart(seats: readonly LobbySeatSnapshot[]): boolean;
}

export function isAllOccupiedAndReady(seats: readonly LobbySeatSnapshot[]): boolean {
  if (seats.length === 0) return false;
  return seats.every((seat) => seat.occupied && seat.isReady);
}
