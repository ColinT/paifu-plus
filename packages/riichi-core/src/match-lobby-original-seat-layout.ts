import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from './seats/original-seat.js';

/** Lobby chair {@code i} maps to {@code layout[i]} for the match (length {@code seatCount}). */
export type OriginalSeatByLobbyChairIndex = readonly OriginalSeat[];

export function getIdentityOriginalSeatByLobbyChairIndex(
  seatCount: number,
): OriginalSeatByLobbyChairIndex {
  if (seatCount > ORIGINAL_SEATS_COMPASS_ORDER.length) {
    throw new Error(`seat count out of range: ${seatCount}`);
  }
  return ORIGINAL_SEATS_COMPASS_ORDER.slice(0, seatCount);
}

export function getOriginalSeatForLobbyChairIndex(
  originalSeatByLobbyChairIndex: OriginalSeatByLobbyChairIndex,
  lobbyChairIndex: number,
): OriginalSeat {
  const originalSeat = originalSeatByLobbyChairIndex[lobbyChairIndex];
  if (originalSeat === undefined) {
    throw new Error(`lobby chair index out of range: ${lobbyChairIndex}`);
  }
  return originalSeat;
}

export function getLobbyChairIndexForOriginalSeat(
  originalSeatByLobbyChairIndex: OriginalSeatByLobbyChairIndex,
  originalSeat: OriginalSeat,
): number {
  const lobbyChairIndex = originalSeatByLobbyChairIndex.indexOf(originalSeat);
  if (lobbyChairIndex < 0) {
    throw new Error(`original seat not present in lobby layout: ${originalSeat}`);
  }
  return lobbyChairIndex;
}

export function assertOriginalSeatByLobbyChairIndexIsPermutation(
  originalSeatByLobbyChairIndex: readonly OriginalSeat[],
  seatCount: number,
): void {
  if (originalSeatByLobbyChairIndex.length !== seatCount) {
    throw new Error(
      `originalSeatByLobbyChairIndex length ${originalSeatByLobbyChairIndex.length} does not match seatCount ${seatCount}`,
    );
  }
  const expected = new Set(ORIGINAL_SEATS_COMPASS_ORDER.slice(0, seatCount));
  for (const originalSeat of originalSeatByLobbyChairIndex) {
    if (!expected.has(originalSeat)) {
      throw new Error(`originalSeatByLobbyChairIndex is not a seat permutation: ${originalSeat}`);
    }
    expected.delete(originalSeat);
  }
  if (expected.size > 0) {
    throw new Error('originalSeatByLobbyChairIndex is missing original seats');
  }
}
