import { describe, expect, it } from 'vitest';
import { isAllOccupiedAndReady } from '../src/lobby-ruleset.js';
import { rulesetRegistry } from '../src/registry.js';
import { RulesetId } from '../src/ruleset-id.js';

describe('lobby rulesets', () => {
  it('draw-discard demo requires all occupied and ready', () => {
    const ruleset = rulesetRegistry.get(RulesetId.DrawDiscardDemo);
    expect(ruleset).toBeDefined();
    const partial = [
      { occupied: true, ready: true },
      { occupied: true, ready: false },
      { occupied: false, ready: false },
      { occupied: false, ready: false },
    ];
    expect(ruleset!.isReadyToStart(partial)).toBe(false);

    const ready = partial.map(() => ({ occupied: true, ready: true }));
    expect(ruleset!.isReadyToStart(ready)).toBe(true);
    expect(isAllOccupiedAndReady(ready)).toBe(true);
  });
});
