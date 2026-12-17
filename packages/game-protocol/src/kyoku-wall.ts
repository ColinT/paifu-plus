import type { OriginalSeat } from './original-seat.js';
import type { ConcealedTileWire } from './concealed-tile-wire.js';
import type { WallTileStackPosition } from './wall-tile-stack-position.js';

/** Where the dice roll broke the combined wall ring (perimeter order East, North, West, South). */
export type KyokuWallBreak = {
  readonly brokenOriginalSeat: OriginalSeat;
  readonly stackIndexFromPlayerRight: number;
};

/** Per-viewer {@link KyokuWall} tile: kernel layout fields plus redacted {@link tile} identity. */
export type KyokuWallTile = {
  readonly stackIndex: number;
  readonly positionInStack: WallTileStackPosition;
  readonly isDeadWall: boolean;
  readonly tile: ConcealedTileWire;
};

/**
 * Remaining wall on the snapshot wire: same shape as kernel `Wall` (`wallBreak` + draw-order
 * `orderedTiles`), with tile ids only where this viewer may see them.
 */
export type KyokuWall = {
  readonly wallBreak: KyokuWallBreak;
  readonly orderedTiles: readonly KyokuWallTile[];
};
