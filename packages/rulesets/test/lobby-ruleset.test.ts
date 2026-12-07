import { describe, expect, it } from 'vitest';
import { isAllOccupiedAndReady } from '../src/lobby-ruleset.js';
import { lobbyFourRuleset } from '../src/lobby-four-ruleset.js';

describe('lobby rulesets', () => {
  it('four-seat ruleset requires all occupied and ready', () => {
    const partial = [
      { occupied: true, ready: true },
      { occupied: true, ready: false },
      { occupied: false, ready: false },
      { occupied: false, ready: false },
    ];
    expect(lobbyFourRuleset.isReadyToStart(partial)).toBe(false);

    const ready = partial.map(() => ({ occupied: true, ready: true }));
    expect(lobbyFourRuleset.isReadyToStart(ready)).toBe(true);
    expect(isAllOccupiedAndReady(ready)).toBe(true);
  });
});
