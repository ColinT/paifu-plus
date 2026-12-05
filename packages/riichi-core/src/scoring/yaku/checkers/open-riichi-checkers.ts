import { Yaku } from '@paifu/game-protocol';
import type { ConditionalYakuChecker } from '../conditional-yaku-checker.js';
import type { WinMatchContext } from '../conditional-yaku-context.js';
import {
  loserPlayer,
  loserProvesAllDiscardsWouldDealIn,
  winnerPlayer,
} from '../../win-situation.js';

/** When open-riichi ron yakuman applies on an open-riichi win. */
export interface OpenRiichiDealInYakumanRule {
  readonly enabled: boolean;
  /** If true, loser can block yakuman by proving every discard was a guaranteed deal-in. */
  readonly allowProofDefense: boolean;
}

export const conditionalOpenRiichiChecker: ConditionalYakuChecker = {
  yaku: Yaku.OpenRiichi,
  matchCount(conditionalContext) {
    if (!conditionalContext.match) return 0;
    return winnerPlayer(conditionalContext.match).openRiichi ? 1 : 0;
  },
};

export function openRiichiDealInYakumanCounts(
  match: WinMatchContext,
  rule: OpenRiichiDealInYakumanRule,
): boolean {
  if (!rule.enabled || match.loser === null) return false;
  if (!winnerPlayer(match).openRiichi) return false;
  const loser = loserPlayer(match);
  if (!loser || loser.riichi) return false;
  if (rule.allowProofDefense && loserProvesAllDiscardsWouldDealIn(match, match.winner)) {
    return false;
  }
  return true;
}

export function openRiichiDealInYakumanChecker(
  rule: OpenRiichiDealInYakumanRule,
): ConditionalYakuChecker {
  return {
    yaku: Yaku.OpenRiichiDealIn,
    matchCount(conditionalContext) {
      const { match, winContext } = conditionalContext;
      if (!match || winContext.isTsumo) return 0;
      return openRiichiDealInYakumanCounts(match, rule) ? 1 : 0;
    },
  };
}
