import { describe, expect, it } from 'vitest';
import {
  ConcealedTileVisibility,
  getTileCatalogMembership,
  parseKyoku,
  type Kyoku,
} from '../src/index.js';
import { KyokuTurnPhase } from '../src/kyoku-turn-phase.js';
import { OriginalSeat } from '../src/original-seat.js';
import { TileId } from '@paifu/tiles';

const catalog = getTileCatalogMembership([TileId.Man1, TileId.Man2, TileId.Man3]);

function createKyokuRecord(deadWallTiles: unknown): Record<string, unknown> {
  return {
    round: 0,
    honba: 0,
    riichiSticks: 0,
    dealerOriginalSeat: OriginalSeat.East,
    diceRoll: { values: [1, 1], total: 2 },
    wallBreak: { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 },
    doraIndicatorTileIds: [TileId.Man1],
    doraIndicatorPerimeterStackIndices: [65],
    deadWallTiles,
    wallRemaining: 50,
    phase: KyokuTurnPhase.Waiting,
  };
}

describe('parseKyoku deadWallTiles', () => {
  it('defaults missing deadWallTiles to an empty array', () => {
    const record = createKyokuRecord(undefined);
    delete record['deadWallTiles'];
    const kyoku: Kyoku = parseKyoku(record, catalog);
    expect(kyoku.deadWallTiles).toEqual([]);
  });

  it('parses mixed hidden and shown dead-wall slots', () => {
    const kyoku = parseKyoku(
      createKyokuRecord([
        { kind: ConcealedTileVisibility.Hidden },
        { kind: ConcealedTileVisibility.Shown, tileId: TileId.Man1 },
      ]),
      catalog,
    );
    expect(kyoku.deadWallTiles).toEqual([
      { kind: ConcealedTileVisibility.Hidden },
      { kind: ConcealedTileVisibility.Shown, tileId: TileId.Man1 },
    ]);
  });
});
