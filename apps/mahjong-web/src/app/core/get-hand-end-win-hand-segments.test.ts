import { describe, expect, it } from 'vitest';
import {
  ConcealedTileVisibility,
  MeldKind,
  MeldedTileOrigin,
  OriginalSeat,
  type HandEndWinReveal,
} from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { OpenCallTilePlacementMode } from '@paifu/rulesets';
import { HandEndWinHandSegmentKind } from './hand-end-win-hand-segment-kind.js';
import { getHandEndWinHandSegments } from './get-hand-end-win-hand-segments.js';

describe('getHandEndWinHandSegments', () => {
  it('orders concealed, open melds, then the ron tile in its own slot', () => {
    const reveal: HandEndWinReveal = {
      originalSeat: OriginalSeat.East,
      concealedTileIds: [TileId.Man2, TileId.Man2],
      melds: [
        {
          kind: MeldKind.Pon,
          tiles: [
            {
              origin: MeldedTileOrigin.FromHand,
              concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Pin8 },
            },
            {
              origin: MeldedTileOrigin.FromHand,
              concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Pin8 },
            },
            {
              origin: MeldedTileOrigin.FromDiscard,
              tileId: TileId.Pin8,
              isTsumogiri: false,
              fromSeat: 1,
            },
          ],
        },
      ],
      winningTileId: TileId.Pin4,
      isWinningTileFromDraw: false,
    };

    const segments = getHandEndWinHandSegments(
      reveal,
      OpenCallTilePlacementMode.SeatRelationRotated,
    );
    expect(segments.map((segment) => segment.kind)).toEqual([
      HandEndWinHandSegmentKind.Concealed,
      HandEndWinHandSegmentKind.OpenMeld,
      HandEndWinHandSegmentKind.WinningTile,
    ]);
    expect(segments[2]).toEqual({
      kind: HandEndWinHandSegmentKind.WinningTile,
      tileId: TileId.Pin4,
    });
  });
});
