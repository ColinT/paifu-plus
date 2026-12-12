import { describe, expect, it } from 'vitest';
import { OriginalSeat, Wind } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  getDiscardCountBySeat,
  getNextLatestDiscardLocation,
  type LatestDiscardLocation,
} from '../src/latest-discard-tracking.js';
import type { TableSeatView } from '../src/table-view-model.js';

function occupiedSeat(discardCount: number): TableSeatView {
  return {
    originalSeat: OriginalSeat.East,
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

function vacantSeat(): TableSeatView {
  return {
    originalSeat: OriginalSeat.East,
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

function seatsWithCounts(counts: readonly number[]): TableSeatView[] {
  return counts.map((count) => occupiedSeat(count));
}

describe('getNextLatestDiscardLocation', () => {
  it('shows no marker on the very first render, even with existing discards', () => {
    const seats = seatsWithCounts([3, 0, 0, 0]);
    const noHistory: (number | undefined)[] = [undefined, undefined, undefined, undefined];
    expect(getNextLatestDiscardLocation(seats, noHistory, null)).toBeNull();
  });

  it('marks the one seat whose discard count grew by exactly one', () => {
    const seats = seatsWithCounts([2, 4, 0, 0]);
    const previous = [2, 3, 0, 0];
    expect(getNextLatestDiscardLocation(seats, previous, null)).toEqual({
      seatIndex: 1,
      discardIndex: 3,
    });
  });

  it('does not guess when more than one seat changed at once and there is no existing marker', () => {
    const seats = seatsWithCounts([3, 4, 0, 0]);
    const previous = [2, 3, 0, 0];
    expect(getNextLatestDiscardLocation(seats, previous, null)).toBeNull();
  });

  it('leaves a still-valid existing marker alone when growth is ambiguous', () => {
    const seats = seatsWithCounts([3, 4, 0, 0]);
    const previous = [2, 3, 0, 0];
    const existing: LatestDiscardLocation = { seatIndex: 0, discardIndex: 1 };
    expect(getNextLatestDiscardLocation(seats, previous, existing)).toEqual(existing);
  });

  it('keeps the current marker when nothing changed', () => {
    const seats = seatsWithCounts([2, 3, 0, 0]);
    const previous = [2, 3, 0, 0];
    const existing: LatestDiscardLocation = { seatIndex: 1, discardIndex: 2 };
    expect(getNextLatestDiscardLocation(seats, previous, existing)).toEqual(existing);
  });

  it('clears the marker once an open call removes the marked discard from its pond', () => {
    const seats = seatsWithCounts([2, 2, 0, 0]);
    const previous = [2, 3, 0, 0];
    const existing: LatestDiscardLocation = { seatIndex: 1, discardIndex: 2 };
    expect(getNextLatestDiscardLocation(seats, previous, existing)).toBeNull();
  });

  it('clears the marker when its seat becomes vacant', () => {
    const seats = [vacantSeat(), occupiedSeat(1), occupiedSeat(0), occupiedSeat(0)];
    const previous = [1, 1, 0, 0];
    const existing: LatestDiscardLocation = { seatIndex: 0, discardIndex: 0 };
    expect(getNextLatestDiscardLocation(seats, previous, existing)).toBeNull();
  });
});

describe('getDiscardCountBySeat', () => {
  it('reports zero for vacant seats and the real count for occupied ones', () => {
    const seats = [occupiedSeat(2), vacantSeat(), occupiedSeat(0), occupiedSeat(5)];
    expect(getDiscardCountBySeat(seats)).toEqual([2, 0, 0, 5]);
  });
});
