import { describe, expect, it } from 'vitest';
import { OriginalSeat, Wind } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { getLatestDiscardLocation } from '../src/latest-discard-tracking.js';
import type { TableSeatView } from '../src/table-view-model.js';

function occupiedSeat(originalSeat: OriginalSeat, discardCount: number): TableSeatView {
  return {
    originalSeat,
    displayName: 'Player',
    score: 25_000,
    seatWind: Wind.East,
    seatWindLabel: 'East',
    isDealer: false,
    isRiichi: false,
    isOccupied: true,
    isSelfSeat: false,
    discards: Array.from({ length: discardCount }, () => ({
      tileId: TileId.Man1,
      isTsumogiri: false,
    })),
    concealedHand: [],
    openMelds: [],
  };
}

function vacantSeat(originalSeat: OriginalSeat): TableSeatView {
  return {
    originalSeat,
    displayName: '',
    score: 0,
    seatWind: Wind.East,
    seatWindLabel: 'East',
    isDealer: false,
    isRiichi: false,
    isOccupied: false,
    isSelfSeat: false,
    discards: [],
    concealedHand: [],
    openMelds: [],
  };
}

describe('getLatestDiscardLocation', () => {
  it('returns null when there is no hint', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 1),
      occupiedSeat(OriginalSeat.South, 1),
      occupiedSeat(OriginalSeat.West, 1),
      occupiedSeat(OriginalSeat.North, 1),
    ];
    expect(getLatestDiscardLocation(seats, null)).toBeNull();
  });

  it('points at the hinted seat\u2019s most recent discard', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 2),
      occupiedSeat(OriginalSeat.South, 5),
      occupiedSeat(OriginalSeat.West, 1),
      occupiedSeat(OriginalSeat.North, 1),
    ];
    expect(getLatestDiscardLocation(seats, OriginalSeat.South)).toEqual({
      seatIndex: 1,
      discardIndex: 4,
    });
  });

  it('returns null when the hinted seat has not discarded yet (e.g. the very first turn)', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 0),
      occupiedSeat(OriginalSeat.South, 0),
      occupiedSeat(OriginalSeat.West, 0),
      occupiedSeat(OriginalSeat.North, 0),
    ];
    expect(getLatestDiscardLocation(seats, OriginalSeat.North)).toBeNull();
  });

  it('returns null when the hinted seat is vacant', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 1),
      vacantSeat(OriginalSeat.South),
      occupiedSeat(OriginalSeat.West, 1),
      occupiedSeat(OriginalSeat.North, 1),
    ];
    expect(getLatestDiscardLocation(seats, OriginalSeat.South)).toBeNull();
  });

  it('stays correct even when several turns are batched into one snapshot', () => {
    // Every seat grew by more than one since the viewer's last render, but the hint still
    // points at exactly one real discard: no history or diffing is needed.
    const seats = [
      occupiedSeat(OriginalSeat.East, 6),
      occupiedSeat(OriginalSeat.South, 6),
      occupiedSeat(OriginalSeat.West, 6),
      occupiedSeat(OriginalSeat.North, 7),
    ];
    expect(getLatestDiscardLocation(seats, OriginalSeat.North)).toEqual({
      seatIndex: 3,
      discardIndex: 6,
    });
  });
});
