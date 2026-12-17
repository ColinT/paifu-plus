import type { ConcealedTileWire } from './concealed-tile-wire.js';
import type { WallTileStackPosition } from './wall-tile-stack-position.js';

/** One tile still in `Wall.orderedTiles`, redacted for the client (identity only when revealed). */
export type WallRemainingSlotWire = {
  /** Same as kernel {@link WallTile.stackIndex} (perimeter ring 0..stacksPerSide×4−1). */
  readonly stackIndex: number;
  readonly positionInStack: WallTileStackPosition;
  readonly isDeadWall: boolean;
  readonly tile: ConcealedTileWire;
};
