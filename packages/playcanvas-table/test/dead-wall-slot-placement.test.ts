import { describe, expect, it } from 'vitest';
import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from '@paifu/game-protocol';
import { toKyoku } from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../../rulesets/src/draw-discard/draw-discard-ruleset.js';
import { drawDiscardMatchEngine } from '../../rulesets/src/draw-discard/draw-discard-match-engine.js';
import { replayDrawDiscardKyoku } from '../../rulesets/src/draw-discard/draw-discard-replay.js';
import {
  getPerimeterStackIndexNthFromRingEnd,
  YONMA_INITIAL_DORA_STACKS_FROM_RING_END,
} from '../../rulesets/src/draw-discard/riichi-dead-wall-layout.js';
import { WALL_TILES_PER_STACK } from '../../rulesets/src/draw-discard/wall-break.js';
import { getCompassOrderIndexForOriginalSeat } from '../src/original-seat-compass-order.js';
import {
  getPerimeterStackIndexForWallSideStack,
  WALL_STACKS_PER_SIDE,
} from '../src/wall-placement.js';
describe('dead wall dora slot placement', () => {
  it('maps initial dora to the top tile of the 3rd-last yonma perimeter stack', () => {
    const started = drawDiscardMatchEngine.startMatch(
      {
        seed: 'riichi-dead-wall-deal',
        opponentTedashiAnimationSeed: 'tedashi',
        startingScores: new Map(),
      },
      drawDiscardDemoRuleset,
    );
    const deal = started.events[0]!;
    const record = { ...started.record, kyokuLog: [deal] };
    const state = replayDrawDiscardKyoku(record, drawDiscardDemoRuleset);
    const kyoku = toKyoku(state, OriginalSeat.East);
    expect(kyoku.doraIndicatorPerimeterStackIndices).toHaveLength(1);

    const stacksPerSide =
      drawDiscardDemoRuleset.tileset.wallTileIds.length / (4 * WALL_TILES_PER_STACK);
    const expectedPerimeterStack = getPerimeterStackIndexNthFromRingEnd(
      stacksPerSide,
      YONMA_INITIAL_DORA_STACKS_FROM_RING_END,
    );
    expect(kyoku.doraIndicatorPerimeterStackIndices[0]).toBe(expectedPerimeterStack);

    let foundStackOnTable = false;
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const sideIndex = getCompassOrderIndexForOriginalSeat(originalSeat);
      for (let stackIndex = 0; stackIndex < WALL_STACKS_PER_SIDE; stackIndex += 1) {
        if (
          getPerimeterStackIndexForWallSideStack(sideIndex, stackIndex) === expectedPerimeterStack
        ) {
          foundStackOnTable = true;
          break;
        }
      }
    }
    expect(foundStackOnTable).toBe(true);
    expect(kyoku.doraIndicatorTileIds[0]).toBeDefined();
  });
});
