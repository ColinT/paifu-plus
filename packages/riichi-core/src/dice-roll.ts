/**
 * Result of rolling one or more six-sided dice to determine the wall break point. The shape is
 * part of the shared kyoku state contract; the rolling mechanic itself is owned by the ruleset
 * (see `@paifu/rulesets`'s `draw-discard/dice-roll.ts`).
 */
export type DiceRoll = {
  readonly values: readonly number[];
  readonly total: number;
};
