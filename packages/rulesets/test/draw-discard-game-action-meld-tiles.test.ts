import { describe, expect, it } from 'vitest';
import { GameActionKind } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createClaimWindowOpenCallMeldPreviewContext,
  getOpenCallSeatRelation,
  getStandardCalledTileSlotIndexForSeatRelation,
  OriginalSeat,
} from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';

describe('getDrawDiscardGameActionMeldTiles via drawDiscardDemoRuleset', () => {
  it('places the called tile in the seat-relation slot for a pon preview (toimen)', () => {
    const callerOriginalSeat = OriginalSeat.South;
    const discarderOriginalSeat = OriginalSeat.North;
    const candidateTiles = [
      { tileId: TileId.Man5, isCalledTile: false },
      { tileId: TileId.Man5Red, isCalledTile: false },
      { tileId: TileId.Man5, isCalledTile: true },
    ];
    const tiles = drawDiscardDemoRuleset.getGameActionMeldTiles(
      { kind: GameActionKind.Pon, tileIds: [TileId.Man5, TileId.Man5Red] },
      candidateTiles,
      [],
      createClaimWindowOpenCallMeldPreviewContext(callerOriginalSeat, discarderOriginalSeat),
    );
    const seatRelation = getOpenCallSeatRelation(callerOriginalSeat, discarderOriginalSeat);
    const expectedCalledSlot = getStandardCalledTileSlotIndexForSeatRelation(seatRelation, 3);
    expect(tiles).toHaveLength(3);
    expect(tiles.findIndex((tile) => tile.isCalledTile)).toBe(expectedCalledSlot);
    expect(expectedCalledSlot).toBe(1);
  });
});
