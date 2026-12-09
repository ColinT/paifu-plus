import { describe, expect, it } from 'vitest';
import { isAllOccupiedAndReady } from '../src/lobby-ruleset.js';
import { rulesetRegistry } from '../src/registry.js';
import { RulesetId } from '../src/ruleset-id.js';

describe('lobby rulesets', () => {
  it('draw-discard demo requires all occupied and ready', () => {
    const ruleset = rulesetRegistry.get(RulesetId.DrawDiscardDemo);
    expect(ruleset).toBeDefined();
    const partial = [
      { occupied: true, isReady: true },
      { occupied: true, isReady: false },
      { occupied: false, isReady: false },
      { occupied: false, isReady: false },
    ];
    expect(ruleset!.isReadyToStart(partial)).toBe(false);

    const allReady = partial.map(() => ({ occupied: true, isReady: true }));
    expect(ruleset!.isReadyToStart(allReady)).toBe(true);
    expect(isAllOccupiedAndReady(allReady)).toBe(true);
  });
});
