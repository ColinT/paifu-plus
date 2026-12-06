/** Fu calculation for a finalized hand. */

import { Wind } from '@paifu/game-protocol';
import { SetKind } from './set-kind.js';
import { WaitType } from './wait-type.js';
import type { AgariHandView, FullSet } from './types.js';
import {
  DRAGON_SCORING_TILES,
  isTerminalOrHonorScoringTile,
  type ScoringTile,
  windToScoringTile,
} from './scoring-tile.js';

export function isPinfuShape(
  sets: FullSet[],
  pair: ScoringTile,
  wait: WaitType,
  hand: AgariHandView,
  menzen: boolean,
): boolean {
  if (!menzen) return false;
  if (!sets.every((set) => set.kind === SetKind.Sequence)) return false;
  if (wait !== WaitType.Ryanmen) return false;
  if (DRAGON_SCORING_TILES.includes(pair)) return false;
  if (pair === windToScoringTile(hand.roundWind)) return false;
  if (pair === windToScoringTile(hand.seatWind)) return false;
  return true;
}

export function calcFu(
  sets: FullSet[],
  pair: ScoringTile,
  wait: WaitType,
  hand: AgariHandView,
  menzen: boolean,
): number {
  if (isPinfuShape(sets, pair, wait, hand, menzen)) {
    return hand.isTsumo ? 20 : 30;
  }

  let fu = 20;
  if (wait === WaitType.Kanchan || wait === WaitType.Penchan || wait === WaitType.Tanki) fu += 2;
  if (DRAGON_SCORING_TILES.includes(pair)) fu += 2;
  if (pair === windToScoringTile(hand.roundWind)) fu += 2;
  if (pair === windToScoringTile(hand.seatWind)) fu += 2;

  for (const set of sets) {
    if (set.kind === SetKind.Sequence) continue;
    const term = isTerminalOrHonorScoringTile(set.anchor);
    if (set.kind === SetKind.Kan) fu += set.open ? (term ? 16 : 8) : term ? 32 : 16;
    else fu += set.open ? (term ? 4 : 2) : term ? 8 : 4;
  }

  if (hand.isTsumo) fu += 2;
  else if (menzen) fu += 10;

  fu = Math.ceil(fu / 10) * 10;
  if (!hand.isTsumo && fu === 20) fu = 30;
  return fu;
}

export function isDealerSeatWind(seatWind: Wind): boolean {
  return seatWind === Wind.East;
}
