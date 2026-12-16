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
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { drawDiscardMatchEngine } from '../src/draw-discard/draw-discard-match-engine.js';
import { replayDrawDiscardKyoku } from '../src/draw-discard/draw-discard-replay.js';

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
    expect(deal.doraIndicatorTileIds[0]).toBe(deal.deadWallTileIds[4]);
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
    const shownCount = kyokuWire.deadWallTiles.filter(
      (slot) => slot.kind === ConcealedTileVisibility.Shown,
    ).length;
    expect(shownCount).toBe(1);
    const hiddenWithTileId = kyokuWire.deadWallTiles.filter(
      (slot) =>
        slot.kind === ConcealedTileVisibility.Shown && slot.tileId === deal.uraIndicatorTileIds[0],
    );
    expect(hiddenWithTileId).toHaveLength(0);
  });
});
