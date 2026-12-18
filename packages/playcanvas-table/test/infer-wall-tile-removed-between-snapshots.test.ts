import { describe, expect, it } from 'vitest';
import {
  ConcealedTileVisibility,
  OriginalSeat,
  WallTileStackPosition,
  type KyokuWall,
} from '@paifu/game-protocol';
import { inferSingleKyokuWallTileRemovedBetweenSnapshots } from '../src/infer-wall-tile-removed-between-snapshots.js';

function wallWithTiles(
  tiles: readonly {
    readonly stackIndex: number;
    readonly positionInStack: WallTileStackPosition;
    readonly isDeadWall: boolean;
  }[],
): KyokuWall {
  return {
    wallBreak: { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 },
    orderedTiles: tiles.map((tile) => ({
      stackIndex: tile.stackIndex,
      positionInStack: tile.positionInStack,
      isDeadWall: tile.isDeadWall,
      tile: { kind: ConcealedTileVisibility.Hidden },
    })),
  };
}

describe('inferSingleKyokuWallTileRemovedBetweenSnapshots', () => {
  it('returns null when there is no previous wall', () => {
    const current = wallWithTiles([
      { stackIndex: 0, positionInStack: WallTileStackPosition.Top, isDeadWall: false },
    ]);
    expect(inferSingleKyokuWallTileRemovedBetweenSnapshots(null, current)).toBeNull();
  });

  it('detects one removed physical slot (rinshan dead-wall example)', () => {
    const previous = wallWithTiles([
      { stackIndex: 66, positionInStack: WallTileStackPosition.Top, isDeadWall: true },
      { stackIndex: 66, positionInStack: WallTileStackPosition.Bottom, isDeadWall: true },
    ]);
    const current = wallWithTiles([
      { stackIndex: 66, positionInStack: WallTileStackPosition.Bottom, isDeadWall: true },
    ]);
    const removal = inferSingleKyokuWallTileRemovedBetweenSnapshots(previous, current);
    expect(removal).toEqual({
      perimeterStackIndex: 66,
      positionInStack: WallTileStackPosition.Top,
      isDeadWall: true,
    });
  });
});
