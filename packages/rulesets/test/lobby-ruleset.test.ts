import { describe, expect, it } from 'vitest';
import '../src/load-hard-coded-rulesets.js';
import { kyokuGameRuleset } from '../src/riichi/kyoku-ruleset.js';
import { isAllOccupiedAndReady } from '../src/lobby-ruleset.js';

describe('lobby rulesets', () => {
  it('kyoku ruleset requires all occupied and ready', () => {
    const ruleset = kyokuGameRuleset;
    const partial = [
      { occupied: true, isReady: true },
      { occupied: true, isReady: false },
      { occupied: false, isReady: false },
      { occupied: false, isReady: false },
    ];
    expect(ruleset.isReadyToStart(partial)).toBe(false);

    const allReady = partial.map(() => ({ occupied: true, isReady: true }));
    expect(ruleset.isReadyToStart(allReady)).toBe(true);
    expect(isAllOccupiedAndReady(allReady)).toBe(true);
  });
});
