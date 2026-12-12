import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from '@paifu/game-protocol';
import { originalSeatOrdinal } from './original-seat.js';

/**
 * How a discard's seat relates to the calling player's own seat, for open-call meld tile
 * placement (the physical convention of rotating the called tile toward the discarder's side).
 */
export enum OpenCallSeatRelation {
  /** The seat whose turn immediately precedes the caller's own turn (to the caller's left). */
  Kamicha = 'kamicha',
  /** The seat directly across the table from the caller. */
  Toimen = 'toimen',
  /** The seat whose turn immediately follows the caller's own turn (to the caller's right). */
  Shimocha = 'shimocha',
}

const SEAT_COUNT = ORIGINAL_SEATS_COMPASS_ORDER.length;

/** How `fromSeat` (the discarder) relates to `callerSeat` (the player claiming the tile). */
export function getOpenCallSeatRelation(
  callerSeat: OriginalSeat,
  fromSeat: OriginalSeat,
): OpenCallSeatRelation {
  const turnOrderOffset =
    (originalSeatOrdinal(fromSeat) - originalSeatOrdinal(callerSeat) + SEAT_COUNT) % SEAT_COUNT;
  switch (turnOrderOffset) {
    case SEAT_COUNT - 1:
      return OpenCallSeatRelation.Kamicha;
    case SEAT_COUNT - 2:
      return OpenCallSeatRelation.Toimen;
    case 1:
      return OpenCallSeatRelation.Shimocha;
    default:
      throw new Error('open call seat relation requires fromSeat to differ from callerSeat');
  }
}

const CALLED_TILE_SLOT_INDEX_BY_SEAT_RELATION: Record<OpenCallSeatRelation, number> = {
  [OpenCallSeatRelation.Kamicha]: 0,
  [OpenCallSeatRelation.Toimen]: 1,
  [OpenCallSeatRelation.Shimocha]: 2,
};

/**
 * Which slot (0, 1, or 2) of a 3-tile open meld the rotated, called-from-discard tile occupies,
 * so the meld visually faces the seat it was taken from (kamicha → near end, toimen → middle,
 * shimocha → far end).
 */
export function getCalledTileSlotIndexForSeatRelation(relation: OpenCallSeatRelation): number {
  return CALLED_TILE_SLOT_INDEX_BY_SEAT_RELATION[relation];
}
