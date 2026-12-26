import { describe, expect, it } from 'vitest';
import { ConcealedTileVisibility, OriginalSeat, WallTileStackPosition } from '@paifu/game-protocol';
import { RIICHI_DEAD_WALL_TILE_COUNT, toKyoku } from '@paifu/riichi-core';
import { kyokuGameRuleset } from '../../rulesets/src/riichi/kyoku-ruleset.js';
import { riichiMatchEngine } from '../../rulesets/src/riichi/match-engine.js';
import { createRiichiStartMatchParams } from '../../rulesets/src/riichi/create-riichi-start-match-params.js';
import { replayRiichiKyoku } from '../../rulesets/src/riichi/replay.js';
import { getInitialDoraIndicatorStackIndex } from '../../rulesets/src/riichi/riichi-dead-wall-layout.js';
import { WALL_TILES_PER_STACK } from '../../rulesets/src/riichi/wall-break.js';

describe('remaining wall slots for table rendering', () => {
  it('lists revealed dora at (wallBreak stack − 2) mod total stacks (top tile)', () => {
    const started = riichiMatchEngine.startMatch(
      createRiichiStartMatchParams(kyokuGameRuleset, {
        seed: 'riichi-dead-wall-deal',
        opponentTedashiAnimationSeed: 'tedashi',
      }),
      kyokuGameRuleset,
    );
    const deal = started.events[0]!;
    const record = { ...started.record, kyokuLog: [deal] };
    const state = replayRiichiKyoku(record, kyokuGameRuleset);
    const kyoku = toKyoku(state, OriginalSeat.East);

    const stacksPerSide = kyokuGameRuleset.tileset.wallTileIds.length / (4 * WALL_TILES_PER_STACK);
    const expectedDoraStackIndex = getInitialDoraIndicatorStackIndex(deal.wallBreak, stacksPerSide);
    const doraTileId = kyoku.doraIndicatorTileIds[0]!;
    const revealedDoraSlots = kyoku.wall.orderedTiles.filter(
      (wallSlot) =>
        wallSlot.tile.kind === ConcealedTileVisibility.Shown && wallSlot.tile.tileId === doraTileId,
    );
    expect(revealedDoraSlots).toHaveLength(1);
    expect(revealedDoraSlots[0]!.stackIndex).toBe(expectedDoraStackIndex);
    expect(revealedDoraSlots[0]!.positionInStack).toBe(WallTileStackPosition.Top);

    expect(kyoku.wall.orderedTiles.length).toBe(
      deal.wallTileIds.length + deal.deadWallTileIds.length,
    );
    expect(deal.deadWallTileIds.length).toBe(RIICHI_DEAD_WALL_TILE_COUNT);
  });
});
