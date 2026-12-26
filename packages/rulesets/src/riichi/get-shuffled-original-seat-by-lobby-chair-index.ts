import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  type OriginalSeatByLobbyChairIndex,
  seededRandom,
} from '@paifu/riichi-core';

export function getShuffledOriginalSeatByLobbyChairIndex(
  seatCount: number,
  seed: string,
): OriginalSeatByLobbyChairIndex {
  if (seatCount > ORIGINAL_SEATS_COMPASS_ORDER.length) {
    throw new Error(`seat count out of range: ${seatCount}`);
  }
  const random = seededRandom(`${seed}:original-seat-shuffle`);
  const perm = [...ORIGINAL_SEATS_COMPASS_ORDER.slice(0, seatCount)];
  for (let shuffleIndex = perm.length - 1; shuffleIndex > 0; shuffleIndex -= 1) {
    const swapIndex = Math.floor(random() * (shuffleIndex + 1));
    const atShuffle = perm[shuffleIndex]!;
    const atSwap = perm[swapIndex]!;
    perm[shuffleIndex] = atSwap;
    perm[swapIndex] = atShuffle;
  }
  return perm;
}
