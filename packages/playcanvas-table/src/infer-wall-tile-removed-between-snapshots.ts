import { WallTileStackPosition, type KyokuWall, type KyokuWallTile } from '@paifu/game-protocol';

export type InferredKyokuWallTileRemoval = {
  readonly perimeterStackIndex: number;
  readonly positionInStack: WallTileStackPosition;
  readonly isDeadWall: boolean;
};

function getKyokuWallTilePoolKey(wallTile: KyokuWallTile): string {
  return `${wallTile.stackIndex}:${wallTile.positionInStack}`;
}

/** When exactly one physical wall slot left the snapshot, return its coordinates (live or rinshan draw). */
export function inferSingleKyokuWallTileRemovedBetweenSnapshots(
  previousWall: KyokuWall | null,
  currentWall: KyokuWall,
): InferredKyokuWallTileRemoval | null {
  if (previousWall === null) {
    return null;
  }
  const previousTiles = previousWall.orderedTiles;
  const currentTiles = currentWall.orderedTiles;
  if (previousTiles.length !== currentTiles.length + 1) {
    return null;
  }
  const currentKeys = new Set(currentTiles.map((wallTile) => getKyokuWallTilePoolKey(wallTile)));
  const removedTiles = previousTiles.filter(
    (wallTile) => !currentKeys.has(getKyokuWallTilePoolKey(wallTile)),
  );
  if (removedTiles.length !== 1) {
    return null;
  }
  const removed = removedTiles[0]!;
  return {
    perimeterStackIndex: removed.stackIndex,
    positionInStack: removed.positionInStack,
    isDeadWall: removed.isDeadWall,
  };
}
