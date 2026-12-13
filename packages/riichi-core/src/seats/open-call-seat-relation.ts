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

/**
 * Standard riichi convention for which slot of an open meld the rotated, called-from-discard
 * tile occupies, so the meld visually faces the seat it was taken from (kamicha → near end,
 * toimen → second slot, shimocha → far end). Toimen's slot stays fixed at index 1 regardless of
 * meld size; only the shimocha slot moves to track the meld's actual last index, so a 4-tile
 * kan rotates the same way a 3-tile pon or chi does.
 *
 * Call placement is a ruleset decision — other conventions (e.g. some Chinese rulesets) rotate
 * differently — so this is a reusable default for {@link MatchRuleset.getCalledTileSlotIndexForSeatRelation}
 * to delegate to, not something callers reach for directly; see `getStandardKanCompleteHandSizeForMelds`
 * for the same pattern.
 */
export function getStandardCalledTileSlotIndexForSeatRelation(
  relation: OpenCallSeatRelation,
  meldTileCount: number,
): number {
  switch (relation) {
    case OpenCallSeatRelation.Kamicha:
      return 0;
    case OpenCallSeatRelation.Toimen:
      return 1;
    case OpenCallSeatRelation.Shimocha:
      return meldTileCount - 1;
  }
}
