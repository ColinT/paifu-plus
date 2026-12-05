/** Known ruleset identifiers (stable wire / API values). */

export const RulesetId = {
  /** Four-player East-round ladder riichi (aka, kiriage mangan, closed tanyao). */
  Ladder: 'ladder',
} as const;

export type RulesetIdValue = (typeof RulesetId)[keyof typeof RulesetId];
