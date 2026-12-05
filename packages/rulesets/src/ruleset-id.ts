/** Known ruleset identifiers (stable wire / API values). */

export const RulesetId = {
  /** Legacy catalog id — aliases to Mahjong Soul standard. */
  RiichiDefault: 'riichi-default',
  /** Mahjong Soul four-player East-round standard riichi (aka, kiriage mangan, uma 20/10). */
  MahjongSoulStandard: 'mahjong-soul-standard',
} as const;

export type RulesetIdValue = (typeof RulesetId)[keyof typeof RulesetId];
