import { WallTilePosition } from './wall.js';

/** Physical wall ring coordinates for one riichi dead-wall layout slot (stable after wall break). */
export type DeadWallSlotPhysicalPosition = {
  readonly stackIndex: number;
  readonly positionInStack: WallTilePosition;
};
