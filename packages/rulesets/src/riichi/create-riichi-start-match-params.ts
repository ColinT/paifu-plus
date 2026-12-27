import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  type MatchRuleset,
  type OriginalSeat,
  type OriginalSeatByLobbyChairIndex,
  type StartMatchParams,
} from '@paifu/riichi-core';
import { getOriginalSeatByLobbyChairIndexForMatchStart } from './get-original-seat-by-lobby-chair-index-for-match-start.js';

export function createRiichiStartMatchParams(
  ruleset: MatchRuleset,
  options: {
    readonly seed: string;
    readonly opponentTedashiAnimationSeed: string;
    readonly startingScores?: ReadonlyMap<OriginalSeat, number>;
    readonly originalSeatByLobbyChairIndex?: OriginalSeatByLobbyChairIndex;
    readonly hostSelectedOriginalSeatByLobbyChairIndex?: OriginalSeatByLobbyChairIndex;
  },
): StartMatchParams {
  const seatCount = ruleset.seatCount;
  const startingScores =
    options.startingScores ??
    new Map(
      ORIGINAL_SEATS_COMPASS_ORDER.slice(0, seatCount).map((originalSeat) => [
        originalSeat,
        ruleset.startingScore,
      ]),
    );
  const originalSeatByLobbyChairIndex =
    options.originalSeatByLobbyChairIndex ??
    getOriginalSeatByLobbyChairIndexForMatchStart(
      ruleset,
      seatCount,
      options.seed,
      options.hostSelectedOriginalSeatByLobbyChairIndex,
    );
  return {
    seed: options.seed,
    opponentTedashiAnimationSeed: options.opponentTedashiAnimationSeed,
    startingScores,
    originalSeatByLobbyChairIndex,
  };
}
