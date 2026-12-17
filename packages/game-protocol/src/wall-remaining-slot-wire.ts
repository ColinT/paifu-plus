import type { ConcealedTileWire } from './concealed-tile-wire.js';
import type { WallTileStackPosition } from './wall-tile-stack-position.js';

/** One tile still in `Wall.orderedTiles`, redacted for the client (identity only when revealed). */
export type WallRemainingSlotWire = {
  readonly perimeterStackIndex: number;
  readonly positionInStack: WallTileStackPosition;
  readonly isDeadWall: boolean;
  readonly tile: ConcealedTileWire;
};
