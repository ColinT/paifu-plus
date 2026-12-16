import { describe, expect, it } from 'vitest';
import {
  LatestDiscardOrCallLocationKind,
  MeldKind,
  OriginalSeat,
  Wind,
} from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  getLatestDiscardIndicatorAnchor,
  LatestDiscardIndicatorAnchorKind,
} from '../src/latest-discard-tracking.js';
import { TableOpenMeldTileOrientation, type TableSeatView } from '../src/table-view-model.js';

function occupiedSeat(
  originalSeat: OriginalSeat,
  discardCount: number,
  openMelds: TableSeatView['openMelds'] = [],
): TableSeatView {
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
    openMelds,
    isAwaitingDiscardAfterCall: false,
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
    isAwaitingDiscardAfterCall: false,
  };
}

describe('getLatestDiscardIndicatorAnchor', () => {
  it('returns null when there is no hint', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 1),
      occupiedSeat(OriginalSeat.South, 1),
      occupiedSeat(OriginalSeat.West, 1),
      occupiedSeat(OriginalSeat.North, 1),
    ];
    expect(getLatestDiscardIndicatorAnchor(seats, null)).toBeNull();
  });

  it('points at the hinted seat\u2019s most recent discard for a pond location', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 2),
      occupiedSeat(OriginalSeat.South, 5),
      occupiedSeat(OriginalSeat.West, 1),
      occupiedSeat(OriginalSeat.North, 1),
    ];
    expect(
      getLatestDiscardIndicatorAnchor(seats, {
        kind: LatestDiscardOrCallLocationKind.Pond,
        seat: OriginalSeat.South,
      }),
    ).toEqual({
      kind: LatestDiscardIndicatorAnchorKind.Pond,
      originalSeat: OriginalSeat.South,
      discardIndex: 4,
    });
  });

  it('returns null for a pond location when the hinted seat has not discarded yet', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 0),
      occupiedSeat(OriginalSeat.South, 0),
      occupiedSeat(OriginalSeat.West, 0),
      occupiedSeat(OriginalSeat.North, 0),
    ];
    expect(
      getLatestDiscardIndicatorAnchor(seats, {
        kind: LatestDiscardOrCallLocationKind.Pond,
        seat: OriginalSeat.North,
      }),
    ).toBeNull();
  });

  it('returns null when the hinted seat is vacant', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 1),
      vacantSeat(OriginalSeat.South),
      occupiedSeat(OriginalSeat.West, 1),
      occupiedSeat(OriginalSeat.North, 1),
    ];
    expect(
      getLatestDiscardIndicatorAnchor(seats, {
        kind: LatestDiscardOrCallLocationKind.Pond,
        seat: OriginalSeat.South,
      }),
    ).toBeNull();
  });

  it('stays correct even when several turns are batched into one snapshot', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 6),
      occupiedSeat(OriginalSeat.South, 6),
      occupiedSeat(OriginalSeat.West, 6),
      occupiedSeat(OriginalSeat.North, 7),
    ];
    expect(
      getLatestDiscardIndicatorAnchor(seats, {
        kind: LatestDiscardOrCallLocationKind.Pond,
        seat: OriginalSeat.North,
      }),
    ).toEqual({
      kind: LatestDiscardIndicatorAnchorKind.Pond,
      originalSeat: OriginalSeat.North,
      discardIndex: 6,
    });
  });

  it('points at the called tile inside the hinted seat\u2019s newest meld for a meld location', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 3),
      occupiedSeat(OriginalSeat.South, 2),
      occupiedSeat(OriginalSeat.West, 2, [
        {
          kind: MeldKind.Pon,
          tiles: [
            {
              tileId: TileId.Man1,
              orientation: TableOpenMeldTileOrientation.FaceUp,
              isTsumogiri: false,
            },
            {
              tileId: TileId.Man1,
              orientation: TableOpenMeldTileOrientation.CalledInPlane,
              isTsumogiri: false,
            },
            {
              tileId: TileId.Man1,
              orientation: TableOpenMeldTileOrientation.FaceUp,
              isTsumogiri: false,
            },
          ],
        },
      ]),
      occupiedSeat(OriginalSeat.North, 1),
    ];
    expect(
      getLatestDiscardIndicatorAnchor(seats, {
        kind: LatestDiscardOrCallLocationKind.Meld,
        seat: OriginalSeat.West,
        isKan: false,
      }),
    ).toEqual({
      kind: LatestDiscardIndicatorAnchorKind.Meld,
      originalSeat: OriginalSeat.West,
      meldIndex: 0,
      tileIndex: 1,
    });
  });

  it('returns null for a kan meld location other than a fresh daiminkan (e.g. kakan)', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 1),
      occupiedSeat(OriginalSeat.South, 1, [
        {
          kind: MeldKind.Chi,
          tiles: [
            {
              tileId: TileId.Man2,
              orientation: TableOpenMeldTileOrientation.FaceUp,
              isTsumogiri: false,
            },
            {
              tileId: TileId.Man3,
              orientation: TableOpenMeldTileOrientation.CalledInPlane,
              isTsumogiri: false,
            },
            {
              tileId: TileId.Man4,
              orientation: TableOpenMeldTileOrientation.FaceUp,
              isTsumogiri: false,
            },
          ],
        },
        {
          kind: MeldKind.Kakan,
          tiles: [
            {
              tileId: TileId.Pin1,
              orientation: TableOpenMeldTileOrientation.FaceUp,
              isTsumogiri: false,
            },
            {
              tileId: TileId.Pin1,
              orientation: TableOpenMeldTileOrientation.CalledInPlane,
              isTsumogiri: false,
            },
            {
              tileId: TileId.Pin1,
              orientation: TableOpenMeldTileOrientation.FaceUp,
              isTsumogiri: false,
            },
            {
              tileId: TileId.Pin1,
              orientation: TableOpenMeldTileOrientation.FaceUp,
              isTsumogiri: false,
              isAddedBesideCalledTile: true,
            },
          ],
        },
      ]),
      occupiedSeat(OriginalSeat.West, 1),
      occupiedSeat(OriginalSeat.North, 1),
    ];
    expect(
      getLatestDiscardIndicatorAnchor(seats, {
        kind: LatestDiscardOrCallLocationKind.Meld,
        seat: OriginalSeat.South,
        isKan: true,
      }),
    ).toBeNull();
  });

  it('returns null for a meld location when the hinted seat has no open melds yet', () => {
    const seats = [
      occupiedSeat(OriginalSeat.East, 3),
      occupiedSeat(OriginalSeat.South, 2),
      occupiedSeat(OriginalSeat.West, 2),
      occupiedSeat(OriginalSeat.North, 1),
    ];
    expect(
      getLatestDiscardIndicatorAnchor(seats, {
        kind: LatestDiscardOrCallLocationKind.Meld,
        seat: OriginalSeat.West,
        isKan: false,
      }),
    ).toBeNull();
  });
});
