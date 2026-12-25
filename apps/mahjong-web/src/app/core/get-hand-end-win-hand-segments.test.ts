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
import { MeldPreviewSlotKind, type MeldPreviewSlot } from './meld-preview-slot.js';

function getFirstShownTileIdFromMeldPreviewSlots(
  previewSlots: readonly MeldPreviewSlot[],
): TileId | undefined {
  for (const slot of previewSlots) {
    if (slot.kind === MeldPreviewSlotKind.Single) {
      if (!slot.tile.isConcealedFromOtherPlayers) {
        return slot.tile.tileId;
      }
    } else if (!slot.calledTile.isConcealedFromOtherPlayers) {
      return slot.calledTile.tileId;
    }
  }
  return undefined;
}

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
    const concealed = segments[0];
    expect(concealed?.kind).toBe(HandEndWinHandSegmentKind.Concealed);
    if (concealed?.kind === HandEndWinHandSegmentKind.Concealed) {
      expect(concealed.tileIds).toEqual(reveal.concealedTileIds);
    }
  });

  it('places open melds in claim order right-to-left beside the concealed row', () => {
    const reveal: HandEndWinReveal = {
      originalSeat: OriginalSeat.East,
      concealedTileIds: [TileId.Man2],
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
        {
          kind: MeldKind.Pon,
          tiles: [
            {
              origin: MeldedTileOrigin.FromHand,
              concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Pin3 },
            },
            {
              origin: MeldedTileOrigin.FromHand,
              concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Pin3 },
            },
            {
              origin: MeldedTileOrigin.FromDiscard,
              tileId: TileId.Pin3,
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
    const openMeldSegments = segments.filter(
      (
        segment,
      ): segment is Extract<
        (typeof segments)[number],
        { kind: HandEndWinHandSegmentKind.OpenMeld }
      > => segment.kind === HandEndWinHandSegmentKind.OpenMeld,
    );
    expect(openMeldSegments).toHaveLength(2);
    expect(getFirstShownTileIdFromMeldPreviewSlots(openMeldSegments[0]!.previewSlots)).toBe(
      TileId.Pin3,
    );
    expect(getFirstShownTileIdFromMeldPreviewSlots(openMeldSegments[1]!.previewSlots)).toBe(
      TileId.Pin8,
    );
  });

  it('keeps a matching in-hand tile for ron pair waits when also showing the called tile', () => {
    const reveal: HandEndWinReveal = {
      originalSeat: OriginalSeat.East,
      concealedTileIds: [
        TileId.Man7,
        TileId.Man5Red,
        TileId.HonorChun,
        TileId.HonorChun,
        TileId.HonorChun,
      ],
      melds: [],
      winningTileId: TileId.Man7,
      isWinningTileFromDraw: false,
    };
    const segments = getHandEndWinHandSegments(
      reveal,
      OpenCallTilePlacementMode.SeatRelationRotated,
    );
    expect(segments.map((segment) => segment.kind)).toEqual([
      HandEndWinHandSegmentKind.Concealed,
      HandEndWinHandSegmentKind.WinningTile,
    ]);
    const concealed = segments[0];
    expect(concealed?.kind).toBe(HandEndWinHandSegmentKind.Concealed);
    if (concealed?.kind === HandEndWinHandSegmentKind.Concealed) {
      expect(concealed.tileIds.filter((tileId) => tileId === TileId.Man7)).toHaveLength(1);
    }
  });
});
