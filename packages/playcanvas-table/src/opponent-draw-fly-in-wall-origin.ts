import type { KyokuWall } from '@paifu/game-protocol';
import {
  inferSingleKyokuWallTileRemovedBetweenSnapshots,
  type InferredKyokuWallTileRemoval,
} from './infer-wall-tile-removed-between-snapshots.js';

export enum OpponentDrawFlyInWallOriginKind {
  FromInferredRemoval = 'fromInferredRemoval',
  FallbackNearWallStack = 'fallbackNearWallStack',
}

export type OpponentDrawFlyInWallOrigin =
  | {
      readonly kind: OpponentDrawFlyInWallOriginKind.FromInferredRemoval;
      readonly removal: InferredKyokuWallTileRemoval;
    }
  | {
      readonly kind: OpponentDrawFlyInWallOriginKind.FallbackNearWallStack;
    };

export function createFallbackOpponentDrawFlyInWallOrigin(): OpponentDrawFlyInWallOrigin {
  return { kind: OpponentDrawFlyInWallOriginKind.FallbackNearWallStack };
}

export function createOpponentDrawFlyInWallOriginFromWallSnapshots(
  previousWall: KyokuWall | null,
  currentWall: KyokuWall,
): OpponentDrawFlyInWallOrigin {
  const removal = inferSingleKyokuWallTileRemovedBetweenSnapshots(previousWall, currentWall);
  if (removal === null) {
    return createFallbackOpponentDrawFlyInWallOrigin();
  }
  return {
    kind: OpponentDrawFlyInWallOriginKind.FromInferredRemoval,
    removal,
  };
}
