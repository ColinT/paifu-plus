/** Fu calculation for a finalized hand. */

import { isTerminalOrHonor } from './hand.js';
import { SetKind } from './set-kind.js';
import { WaitType } from './wait-type.js';
import type { FullSet, WinContext } from './types.js';

const DRAGONS = [31, 32, 33];

export function isPinfuShape(
  sets: FullSet[],
  pair: number,
  wait: WaitType,
  winContext: WinContext,
  menzen: boolean,
): boolean {
  if (!menzen) return false;
  if (!sets.every((set) => set.kind === SetKind.Sequence)) return false;
  if (wait !== WaitType.Ryanmen) return false;
  if (DRAGONS.includes(pair) || pair === winContext.roundWind || pair === winContext.seatWind) {
    return false;
  }
  return true;
}

export function calcFu(
  sets: FullSet[],
  pair: number,
  wait: WaitType,
  winContext: WinContext,
  menzen: boolean,
): number {
  if (isPinfuShape(sets, pair, wait, winContext, menzen)) {
    return winContext.isTsumo ? 20 : 30;
  }

  let fu = 20;
  if (wait === WaitType.Kanchan || wait === WaitType.Penchan || wait === WaitType.Tanki) fu += 2;
  if (DRAGONS.includes(pair)) fu += 2;
  if (pair === winContext.roundWind) fu += 2;
  if (pair === winContext.seatWind) fu += 2;

  for (const set of sets) {
    if (set.kind === SetKind.Sequence) continue;
    const term = isTerminalOrHonor(set.start);
    if (set.kind === SetKind.Kan) fu += set.open ? (term ? 16 : 8) : term ? 32 : 16;
    else fu += set.open ? (term ? 4 : 2) : term ? 8 : 4;
  }

  if (winContext.isTsumo) fu += 2;
  else if (menzen) fu += 10; // menzen ron

  fu = Math.ceil(fu / 10) * 10;
  if (!winContext.isTsumo && fu === 20) fu = 30; // open ron minimum (kuipinfu shape)
  return fu;
}
