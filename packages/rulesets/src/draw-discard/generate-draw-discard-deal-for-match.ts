import type { DealKyokuEvent, MatchRecord, MatchRuleset } from '@paifu/riichi-core';
import type { TonpuDealParams } from './get-tonpu-match-progress-after-hand-end.js';
import { generateDrawDiscardDeal } from './draw-discard-wall.js';

export function generateDrawDiscardDealForMatch(
  matchRuleset: MatchRuleset,
  _match: MatchRecord['match'],
  dealParams: TonpuDealParams,
): DealKyokuEvent {
  return generateDrawDiscardDeal({
    tileset: matchRuleset.tileset,
    seed: dealParams.dealSeed,
    normalHandSize: matchRuleset.normalHandSize,
    diceCount: matchRuleset.diceCount,
    wallPolicy: matchRuleset.wallPolicy,
    dealerOriginalSeat: dealParams.dealerOriginalSeat,
    roundIndex: dealParams.roundIndex,
    honba: dealParams.honba,
    riichiSticks: dealParams.riichiSticks,
  });
}

export function generateInitialDrawDiscardDealForMatch(
  matchRuleset: MatchRuleset,
  matchSeed: string,
): DealKyokuEvent {
  return generateDrawDiscardDeal({
    tileset: matchRuleset.tileset,
    seed: matchSeed,
    normalHandSize: matchRuleset.normalHandSize,
    diceCount: matchRuleset.diceCount,
    wallPolicy: matchRuleset.wallPolicy,
  });
}
