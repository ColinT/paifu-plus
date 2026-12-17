import { describe, expect, it } from 'vitest';
import { ConcealedTileVisibility, MeldKind, WallTileStackPosition } from '@paifu/game-protocol';
import {
  drawRinshanTileFromWall,
  getOrderedIndexOfWallTileAtPerimeterStack,
  getOrderedIndexOfWallTileId,
  getWallDeadWallTileIds,
  getWallLiveTileIds,
  MatchWallPolicyKind,
  OriginalSeat,
  RIICHI_DEAD_WALL_TILE_COUNT,
  toKyoku,
} from '@paifu/riichi-core';
import {
  createKanDoraRevealEventsForRuleset,
  drawKanReplacementTileForKyokuState,
} from '../src/draw-discard/draw-discard-kan-wall-effects.js';
import {
  getDeadWallPhysicalPositionAtLayoutOrdinal,
  getInitialDoraIndicatorStackIndex,
  getInitialDoraIndicatorWallTile,
  getRiichiKanDoraIndicatorDeadWallIndex,
  RiichiDeadWallSlotIndex,
  getRiichiDeadWallSlotOrdinal,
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
    const expectedDoraStackIndex = getInitialDoraIndicatorStackIndex(
      deal.wallBreak,
      stacksPerSideCount,
    );
    const expectedDoraTile = getInitialDoraIndicatorWallTile(
      wallFromDeal,
      deal.wallBreak,
      stacksPerSideCount,
    );
    expect(deal.doraIndicatorTileIds[0]).toBe(expectedDoraTile.tileId);
    expect(expectedDoraTile.stackIndex).toBe(expectedDoraStackIndex);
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
    expect(kyokuWire.doraIndicatorTileIds).toEqual(deal.doraIndicatorTileIds);
    expect(kyokuWire.wall.orderedTiles.length).toBe(
      deal.wallTileIds.length + deal.deadWallTileIds.length,
    );
    const revealedDora = kyokuWire.wall.orderedTiles.find(
      (wallSlot) =>
        wallSlot.tile.kind === ConcealedTileVisibility.Shown &&
        wallSlot.tile.tileId === deal.doraIndicatorTileIds[0],
    );
    expect(revealedDora?.stackIndex).toBe(expectedDoraStackIndex);
    const uraSlot = kyokuWire.wall.orderedTiles.find(
      (wallSlot) =>
        wallSlot.stackIndex === expectedDoraStackIndex &&
        wallSlot.positionInStack === WallTileStackPosition.Bottom,
    );
    expect(uraSlot?.tile.kind).toBe(ConcealedTileVisibility.Hidden);
  });

  it.each([1, 2, 3, 4])(
    'draws rinshan %i from the original dead-wall order, not a live tile',
    (rinshanDrawCount) => {
      const started = drawDiscardMatchEngine.startMatch(
        {
          seed: 'four-rinshan',
          opponentTedashiAnimationSeed: 'tedashi',
          startingScores: new Map(),
        },
        drawDiscardDemoRuleset,
      );
      const deal = started.events[0]!;
      const state = replayDrawDiscardKyoku(
        { ...started.record, kyokuLog: [deal] },
        drawDiscardDemoRuleset,
      );
      const deadCount = RIICHI_DEAD_WALL_TILE_COUNT;
      const originalDead = state.wall.orderedTiles.slice(-deadCount);
      let wall = state.wall;
      for (let drawIndex = 0; drawIndex < rinshanDrawCount; drawIndex += 1) {
        const draw = drawRinshanTileFromWall(wall, deadCount);
        expect(draw.drawn).toBe(originalDead[drawIndex]!.tileId);
        wall = draw.wall;
        expect(getWallDeadWallTileIds(wall, deadCount)).toHaveLength(deadCount);
      }
      expect(wall.orderedTiles).toHaveLength(state.wall.orderedTiles.length - rinshanDrawCount);
    },
  );

  it.each([1, 2, 3, 4])('kan %i draws the tile at its frozen physical rinshan slot', (kanCount) => {
    const started = drawDiscardMatchEngine.startMatch(
      {
        seed: 'frozen-rinshan',
        opponentTedashiAnimationSeed: 'tedashi',
        startingScores: new Map(),
      },
      drawDiscardDemoRuleset,
    );
    const state = replayDrawDiscardKyoku(
      { ...started.record, kyokuLog: [started.events[0]!] },
      drawDiscardDemoRuleset,
    );
    const slots = [
      RiichiDeadWallSlotIndex.Rinshan0,
      RiichiDeadWallSlotIndex.Rinshan1,
      RiichiDeadWallSlotIndex.Rinshan2,
      RiichiDeadWallSlotIndex.Rinshan3,
    ];
    let wall = state.wall;
    for (let kanIndex = 0; kanIndex < kanCount; kanIndex += 1) {
      const kanMelds = Array.from({ length: kanIndex + 1 }, () => ({
        kind: MeldKind.Ankan as const,
        tiles: [],
      }));
      const kanState = {
        ...state,
        wall,
        players: {
          ...state.players,
          [OriginalSeat.East]: { ...state.players[OriginalSeat.East], melds: kanMelds },
        },
      };
      const physical = getDeadWallPhysicalPositionAtLayoutOrdinal(
        state.riichiDeadWallSlotLayout,
        getRiichiDeadWallSlotOrdinal(slots[kanIndex]!),
      )!;
      const expectedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
        wall,
        physical.stackIndex,
        physical.positionInStack,
      );
      const expectedTileId = wall.orderedTiles[expectedIndex]!.tileId;
      const draw = drawKanReplacementTileForKyokuState(kanState, drawDiscardDemoRuleset);
      expect(draw.drawn).toBe(expectedTileId);
      expect(
        getOrderedIndexOfWallTileAtPerimeterStack(
          draw.wall,
          physical.stackIndex,
          physical.positionInStack,
        ),
      ).toBe(-1);
      wall = draw.wall;
    }
  });

  it('freezes dead-wall slot layout on deal and uses it for kan-dora after rinshan', () => {
    const started = drawDiscardMatchEngine.startMatch(
      {
        seed: 'kan-dora-after-rinshan',
        opponentTedashiAnimationSeed: 'tedashi',
        startingScores: new Map(),
      },
      drawDiscardDemoRuleset,
    );
    const deal = started.events[0]!;
    expect(deal.riichiDeadWallSlotLayout).toHaveLength(RIICHI_DEAD_WALL_TILE_COUNT);
    const record = { ...started.record, kyokuLog: [deal] };
    const state = replayDrawDiscardKyoku(record, drawDiscardDemoRuleset);
    expect(state.riichiDeadWallSlotLayout).toEqual(deal.riichiDeadWallSlotLayout);

    const deadCount = RIICHI_DEAD_WALL_TILE_COUNT;
    const rinshanDraw = drawRinshanTileFromWall(state.wall, deadCount);
    const wallAfterRinshan = rinshanDraw.wall;
    const kanLayoutOrdinal = getRiichiKanDoraIndicatorDeadWallIndex(1);
    expect(kanLayoutOrdinal).toBe(
      getRiichiDeadWallSlotOrdinal(RiichiDeadWallSlotIndex.SecondDoraIndicator),
    );
    const staleSliceTileId = getWallDeadWallTileIds(wallAfterRinshan, deadCount)[kanLayoutOrdinal];
    const events = createKanDoraRevealEventsForRuleset(
      state,
      wallAfterRinshan,
      drawDiscardDemoRuleset,
      MeldKind.Ankan,
    );
    expect(events).toHaveLength(1);
    const physical = getDeadWallPhysicalPositionAtLayoutOrdinal(
      state.riichiDeadWallSlotLayout,
      kanLayoutOrdinal,
    );
    expect(physical).not.toBeNull();
    const orderedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
      wallAfterRinshan,
      physical!.stackIndex,
      physical!.positionInStack,
    );
    expect(orderedIndex).toBeGreaterThanOrEqual(0);
    const expectedIndicatorId = wallAfterRinshan.orderedTiles[orderedIndex]!.tileId;
    expect(events[0]!.tileId).toBe(expectedIndicatorId);
    expect(staleSliceTileId).toBeDefined();
    expect(
      getOrderedIndexOfWallTileId(wallAfterRinshan, expectedIndicatorId),
    ).toBeGreaterThanOrEqual(0);
  });
});
