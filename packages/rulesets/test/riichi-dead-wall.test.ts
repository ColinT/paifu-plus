import { describe, expect, it } from 'vitest';
import { ConcealedTileVisibility } from '@paifu/game-protocol';
import {
  getWallDeadWallTileIds,
  getWallLiveTileIds,
  MatchWallPolicyKind,
  OriginalSeat,
  RIICHI_DEAD_WALL_TILE_COUNT,
  toKyoku,
} from '@paifu/riichi-core';
import {
  getInitialDoraIndicatorWallTile,
  getPerimeterStackIndexNthFromRingEnd,
  YONMA_INITIAL_DORA_STACKS_FROM_RING_END,
} from '../src/draw-discard/riichi-dead-wall-layout.js';
import { WALL_TILES_PER_STACK } from '../src/draw-discard/wall-break.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { drawDiscardMatchEngine } from '../src/draw-discard/draw-discard-match-engine.js';
import { replayDrawDiscardKyoku } from '../src/draw-discard/draw-discard-replay.js';
import { createWallFromDealEvent } from '../src/draw-discard/draw-discard-wall.js';

describe('riichi dead wall deal', () => {
  it('splits fourteen trailing tiles and reveals the first dora indicator on start', () => {
    const started = drawDiscardMatchEngine.startMatch(
      {
        seed: 'riichi-dead-wall-deal',
        opponentTedashiAnimationSeed: 'tedashi',
        startingScores: new Map(),
      },
      drawDiscardDemoRuleset,
    );
    const deal = started.events[0]!;
    expect(deal.deadWallTileIds).toHaveLength(RIICHI_DEAD_WALL_TILE_COUNT);
    expect(deal.doraIndicatorTileIds).toHaveLength(1);
    const wallFromDeal = createWallFromDealEvent(deal, drawDiscardDemoRuleset);
    const stacksPerSideCount =
      drawDiscardDemoRuleset.tileset.wallTileIds.length / (4 * WALL_TILES_PER_STACK);
    const expectedDoraTile = getInitialDoraIndicatorWallTile(
      wallFromDeal,
      stacksPerSideCount,
      YONMA_INITIAL_DORA_STACKS_FROM_RING_END,
    );
    expect(deal.doraIndicatorTileIds[0]).toBe(expectedDoraTile.tileId);
    expect(expectedDoraTile.stackIndex).toBe(
      getPerimeterStackIndexNthFromRingEnd(
        stacksPerSideCount,
        YONMA_INITIAL_DORA_STACKS_FROM_RING_END,
      ),
    );
    expect(deal.uraIndicatorTileIds).toHaveLength(1);

    const record = { ...started.record, kyokuLog: [deal] };
    const state = replayDrawDiscardKyoku(record, drawDiscardDemoRuleset);
    expect(state.deadWallTileIds).toEqual(deal.deadWallTileIds);
    expect(state.doraIndicatorTileIds).toEqual(deal.doraIndicatorTileIds);
    const deadCount = RIICHI_DEAD_WALL_TILE_COUNT;
    expect(getWallLiveTileIds(state.wall, deadCount)).toEqual([...deal.wallTileIds]);
    expect(getWallDeadWallTileIds(state.wall, deadCount)).toEqual([...deal.deadWallTileIds]);
    expect(drawDiscardDemoRuleset.wallPolicy).toBe(MatchWallPolicyKind.RiichiFourteenTileDeadWall);

    const kyokuWire = toKyoku(state, OriginalSeat.East);
    expect(kyokuWire.deadWallTiles).toHaveLength(RIICHI_DEAD_WALL_TILE_COUNT);
    expect(kyokuWire.doraIndicatorTileIds).toEqual(deal.doraIndicatorTileIds);
    expect(kyokuWire.remainingWallSlots.length).toBe(
      deal.wallTileIds.length + deal.deadWallTileIds.length,
    );
    const revealedDora = kyokuWire.remainingWallSlots.find(
      (wallSlot) =>
        wallSlot.tile.kind === ConcealedTileVisibility.Shown &&
        wallSlot.tile.tileId === deal.doraIndicatorTileIds[0],
    );
    expect(revealedDora?.perimeterStackIndex).toBe(
      getPerimeterStackIndexNthFromRingEnd(
        stacksPerSideCount,
        YONMA_INITIAL_DORA_STACKS_FROM_RING_END,
      ),
    );
    const hiddenWithTileId = kyokuWire.deadWallTiles.filter(
      (slot) =>
        slot.kind === ConcealedTileVisibility.Shown && slot.tileId === deal.uraIndicatorTileIds[0],
    );
    expect(hiddenWithTileId).toHaveLength(0);
  });
});
