import { type AppBase, Entity, Vec3 } from 'playcanvas';
import { COMPASS_SEAT_WORLD_POSITIONS } from './table-world-layout.js';

export const COMPASS_SEAT_COUNT = COMPASS_SEAT_WORLD_POSITIONS.length;

export type TableCompassSeatAnchors = {
  readonly getSeatAnchor: (seatIndex: number) => Entity;
};

export function createTableCompassSeatAnchors(
  application: AppBase,
  root: Entity,
): TableCompassSeatAnchors {
  void application;
  const seatAnchors: Entity[] = [];

  for (let seatIndex = 0; seatIndex < COMPASS_SEAT_COUNT; seatIndex += 1) {
    const seatWorldPosition = COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? new Vec3(0, 0.2, 0);
    const anchor = new Entity(`compass-seat-${seatIndex}`);
    anchor.setPosition(seatWorldPosition.x, seatWorldPosition.y, seatWorldPosition.z);
    root.addChild(anchor);
    seatAnchors.push(anchor);
  }

  const getSeatAnchor = (seatIndex: number): Entity => {
    const anchor = seatAnchors[seatIndex];
    if (anchor === undefined) {
      throw new Error(`Compass seat anchor index ${seatIndex} is out of range.`);
    }
    return anchor;
  };

  return { getSeatAnchor };
}
