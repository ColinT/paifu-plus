/** Stable wire ids for built-in ruleset presets (`join_room.rulesetId`). */

export const RulesetId = {
  /** Built-in default riichi mahjong preset (ladder / standard ranked options). */
  Ladder: 'ladder',
} as const;

/** Preset id clients should use when no custom ruleset is selected. */
export const defaultRulesetPresetId = RulesetId.Ladder;

export type RulesetIdValue = (typeof RulesetId)[keyof typeof RulesetId];
