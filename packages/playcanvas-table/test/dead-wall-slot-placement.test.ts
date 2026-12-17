import { describe, expect, it } from 'vitest';
import { ConcealedTileVisibility, OriginalSeat, WallTileStackPosition } from '@paifu/game-protocol';
import { toKyoku } from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../../rulesets/src/draw-discard/draw-discard-ruleset.js';
import { drawDiscardMatchEngine } from '../../rulesets/src/draw-discard/draw-discard-match-engine.js';
import { replayDrawDiscardKyoku } from '../../rulesets/src/draw-discard/draw-discard-replay.js';
import {
  getPerimeterStackIndexNthFromRingEnd,
  YONMA_INITIAL_DORA_STACKS_FROM_RING_END,
} from '../../rulesets/src/draw-discard/riichi-dead-wall-layout.js';
import { WALL_TILES_PER_STACK } from '../../rulesets/src/draw-discard/wall-break.js';

describe('remaining wall slots for table rendering', () => {
  it('lists revealed dora on the 3rd-last yonma stack top', () => {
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

    const stacksPerSide =
      drawDiscardDemoRuleset.tileset.wallTileIds.length / (4 * WALL_TILES_PER_STACK);
    const expectedPerimeterStack = getPerimeterStackIndexNthFromRingEnd(
      stacksPerSide,
      YONMA_INITIAL_DORA_STACKS_FROM_RING_END,
    );
    const doraTileId = kyoku.doraIndicatorTileIds[0]!;
    const revealedDoraSlots = kyoku.remainingWallSlots.filter(
      (wallSlot) =>
        wallSlot.tile.kind === ConcealedTileVisibility.Shown && wallSlot.tile.tileId === doraTileId,
    );
    expect(revealedDoraSlots).toHaveLength(1);
    expect(revealedDoraSlots[0]!.perimeterStackIndex).toBe(expectedPerimeterStack);
    expect(revealedDoraSlots[0]!.positionInStack).toBe(WallTileStackPosition.Top);

    const deadWallSlots = kyoku.remainingWallSlots.filter((wallSlot) => wallSlot.isDeadWall);
    expect(deadWallSlots).toHaveLength(14);
  });
});
