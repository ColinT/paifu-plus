import { OriginalSeatAssignmentMode, OriginalSeatRandomizationMethod } from '@paifu/game-protocol';
import {
  assertOriginalSeatByLobbyChairIndexIsPermutation,
  getIdentityOriginalSeatByLobbyChairIndex,
  type MatchRuleset,
  type OriginalSeatByLobbyChairIndex,
} from '@paifu/riichi-core';
import { getShuffledOriginalSeatByLobbyChairIndex } from './get-shuffled-original-seat-by-lobby-chair-index.js';

export function getOriginalSeatByLobbyChairIndexForMatchStart(
  ruleset: MatchRuleset,
  seatCount: number,
  matchSeed: string,
  hostSelectedOriginalSeatByLobbyChairIndex?: OriginalSeatByLobbyChairIndex,
): OriginalSeatByLobbyChairIndex {
  switch (ruleset.originalSeatAssignmentMode) {
    case OriginalSeatAssignmentMode.Selected: {
      const layout =
        hostSelectedOriginalSeatByLobbyChairIndex ??
        getIdentityOriginalSeatByLobbyChairIndex(seatCount);
      assertOriginalSeatByLobbyChairIndexIsPermutation(layout, seatCount);
      return layout;
    }
    case OriginalSeatAssignmentMode.Randomized: {
      switch (ruleset.originalSeatRandomizationMethod) {
        case OriginalSeatRandomizationMethod.Automatic: {
          const layout = getShuffledOriginalSeatByLobbyChairIndex(seatCount, matchSeed);
          assertOriginalSeatByLobbyChairIndexIsPermutation(layout, seatCount);
          return layout;
        }
        case OriginalSeatRandomizationMethod.WindTiles:
        case OriginalSeatRandomizationMethod.Dice:
          throw new Error('interactive original seat ceremony is not implemented');
        case OriginalSeatRandomizationMethod.None:
          throw new Error('randomized original seat assignment requires a randomization method');
        default: {
          const _exhaustive: never = ruleset.originalSeatRandomizationMethod;
          throw new Error(`unknown original seat randomization method: ${String(_exhaustive)}`);
        }
      }
    }
    default: {
      const _exhaustive: never = ruleset.originalSeatAssignmentMode;
      throw new Error(`unknown original seat assignment mode: ${String(_exhaustive)}`);
    }
  }
}
