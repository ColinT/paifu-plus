import { describe, expect, it } from 'vitest';
import { allOccupiedAndReady } from '../src/lobby-ruleset.js';
import { lobbyFourRuleset } from '../src/lobby-four-ruleset.js';

describe('lobby rulesets', () => {
  it('four-seat ruleset requires all occupied and ready', () => {
    const partial = [
      { occupied: true, ready: true },
      { occupied: true, ready: false },
      { occupied: false, ready: false },
      { occupied: false, ready: false },
    ];
    expect(lobbyFourRuleset.canStart(partial)).toBe(false);

    const ready = partial.map(() => ({ occupied: true, ready: true }));
    expect(lobbyFourRuleset.canStart(ready)).toBe(true);
    expect(allOccupiedAndReady(ready)).toBe(true);
  });
});
