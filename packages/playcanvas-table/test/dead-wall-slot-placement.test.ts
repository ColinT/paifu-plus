import { describe, expect, it } from 'vitest';
import { ConcealedTileVisibility, OriginalSeat, WallTileStackPosition } from '@paifu/game-protocol';
import { RIICHI_DEAD_WALL_TILE_COUNT, toKyoku } from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../../rulesets/src/draw-discard/draw-discard-ruleset.js';
import { drawDiscardMatchEngine } from '../../rulesets/src/draw-discard/draw-discard-match-engine.js';
import { replayDrawDiscardKyoku } from '../../rulesets/src/draw-discard/draw-discard-replay.js';
import { getInitialDoraIndicatorStackIndex } from '../../rulesets/src/draw-discard/riichi-dead-wall-layout.js';
import { WALL_TILES_PER_STACK } from '../../rulesets/src/draw-discard/wall-break.js';

describe('remaining wall slots for table rendering', () => {
  it('lists revealed dora at (wallBreak stack − 2) mod total stacks (top tile)', () => {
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
    const expectedDoraStackIndex = getInitialDoraIndicatorStackIndex(deal.wallBreak, stacksPerSide);
    const doraTileId = kyoku.doraIndicatorTileIds[0]!;
    const revealedDoraSlots = kyoku.remainingWallSlots.filter(
      (wallSlot) =>
        wallSlot.tile.kind === ConcealedTileVisibility.Shown && wallSlot.tile.tileId === doraTileId,
    );
    expect(revealedDoraSlots).toHaveLength(1);
    expect(revealedDoraSlots[0]!.stackIndex).toBe(expectedDoraStackIndex);
    expect(revealedDoraSlots[0]!.positionInStack).toBe(WallTileStackPosition.Top);

    expect(kyoku.remainingWallSlots.length).toBe(
      deal.wallTileIds.length + deal.deadWallTileIds.length,
    );
    expect(deal.deadWallTileIds.length).toBe(RIICHI_DEAD_WALL_TILE_COUNT);
  });
});
