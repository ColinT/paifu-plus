import { describe, expect, it } from 'vitest';
import '../src/load-hard-coded-rulesets.js';
import { drawDiscardDemoGameRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { isAllOccupiedAndReady } from '../src/lobby-ruleset.js';

describe('lobby rulesets', () => {
  it('draw-discard demo requires all occupied and ready', () => {
    const ruleset = drawDiscardDemoGameRuleset;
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
