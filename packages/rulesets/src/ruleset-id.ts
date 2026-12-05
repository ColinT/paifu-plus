/** Known ruleset identifiers (stable wire / API values). */

export const RulesetId = {
  /** Four-player East-round ladder riichi (aka, kiriage mangan, closed tanyao). */
  Ladder: 'ladder',
} as const;

/** Legacy join_room rulesetId values that resolve to {@link RulesetId.Ladder}. */
export const LadderRulesetLegacyId = {
  RiichiDefault: 'riichi-default',
  MahjongSoulStandard: 'mahjong-soul-standard',
} as const;

export type RulesetIdValue = (typeof RulesetId)[keyof typeof RulesetId];
