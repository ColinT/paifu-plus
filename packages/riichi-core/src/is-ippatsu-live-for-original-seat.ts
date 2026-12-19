import type { KyokuState } from './kyoku-state.js';
import type { OriginalSeat } from './seats/original-seat.js';

export function isIppatsuLiveForOriginalSeat(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
): boolean {
  return kyoku.ippatsuEligibleOriginalSeat === originalSeat;
}
