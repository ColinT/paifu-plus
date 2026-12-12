import { Entity } from 'playcanvas';
import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from '@paifu/game-protocol';
import { getCompassSeatWorldPosition } from './table-world-layout.js';

export const COMPASS_SEAT_COUNT = ORIGINAL_SEATS_COMPASS_ORDER.length;

export type TableCompassSeatAnchors = {
  readonly getSeatAnchor: (originalSeat: OriginalSeat) => Entity;
};

export function createTableCompassSeatAnchors(root: Entity): TableCompassSeatAnchors {
  const seatAnchorByOriginalSeat = new Map<OriginalSeat, Entity>();

  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const seatWorldPosition = getCompassSeatWorldPosition(originalSeat);
    const anchor = new Entity(`compass-seat-${originalSeat}`);
    anchor.setPosition(seatWorldPosition.x, seatWorldPosition.y, seatWorldPosition.z);
    root.addChild(anchor);
    seatAnchorByOriginalSeat.set(originalSeat, anchor);
  }

  const getSeatAnchor = (originalSeat: OriginalSeat): Entity => {
    const anchor = seatAnchorByOriginalSeat.get(originalSeat);
    if (anchor === undefined) {
      throw new Error(`Compass seat anchor for ${originalSeat} is missing.`);
    }
    return anchor;
  };

  return { getSeatAnchor };
}
