/** Result of rolling one or more six-sided dice to determine the wall break point. */
export type DiceRoll = {
  readonly values: readonly number[];
  readonly total: number;
};

/** Rolls `diceCount` six-sided dice from `random` (consumes one draw per die, in order). */
export function rollDice(diceCount: number, random: () => number): DiceRoll {
  if (diceCount <= 0) {
    throw new Error('diceCount must be positive');
  }
  const values: number[] = [];
  for (let dieIndex = 0; dieIndex < diceCount; dieIndex += 1) {
    values.push(Math.floor(random() * 6) + 1);
  }
  const total = values.reduce((sum, value) => sum + value, 0);
  return { values, total };
}
