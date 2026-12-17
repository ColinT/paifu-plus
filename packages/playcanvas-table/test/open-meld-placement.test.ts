import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { getTableSeatViewBasisXZ } from '../src/table-seat-planar-geometry.js';
import { getCompassSeatWorldPosition } from '../src/table-world-layout.js';
import {
  getOpenMeldSetSpanAlongPlayerRight,
  getOpenMeldTileCenterOffsetAlongPlayerRightInSet,
  getOpenMeldTileCenterWorldXZ,
  getOpenMeldTileFootprintAlongPlayerRight,
  getOpenMeldTileCenterAlongTowardSeat,
} from '../src/open-meld-placement.js';
import { getSeatHandSlotOffsetAlongPlayerRight } from '../src/seat-hand-placement.js';
import { DISCARD_TILE_WORLD_WIDTH } from '../src/discard-pond-placement.js';
import { MeldKind, OriginalSeat } from '@paifu/game-protocol';
import {
  TableOpenMeldTileFace,
  TableOpenMeldTileOrientation,
  type TableOpenMeld,
} from '../src/table-view-model.js';

describe('open meld placement', () => {
  it('places open melds on the player-right side of the hand row', () => {
    const originalSeat = OriginalSeat.East;
    const seat = getCompassSeatWorldPosition(originalSeat);
    const normalHandSize = 14;
    const rightHandAlongPlayerRight = getSeatHandSlotOffsetAlongPlayerRight(
      normalHandSize - 1,
      normalHandSize,
      true,
      normalHandSize,
    );
    const meld: TableOpenMeld = {
      kind: MeldKind.Pon,
      tiles: [
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    };
    const firstMeldCenter = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      originalSeat,
      meld,
      0,
      [],
      normalHandSize,
    );
    const basis = getTableSeatViewBasisXZ(seat.x, seat.z);
    const handCenter = {
      x: seat.x + rightHandAlongPlayerRight * basis.playerRight.x,
      z: seat.z + rightHandAlongPlayerRight * basis.playerRight.z,
    };
    const offsetX = firstMeldCenter.x - handCenter.x;
    const offsetZ = firstMeldCenter.z - handCenter.z;
    const alongPlayerRight = offsetX * basis.playerRight.x + offsetZ * basis.playerRight.z;
    expect(alongPlayerRight).toBeGreaterThan(0.05);
  });

  it('widens spacing when the called tile is rotated in the row', () => {
    const faceUpOnly = {
      kind: MeldKind.Chi,
      tiles: [
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man2, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man3, orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    } satisfies TableOpenMeld;
    const withRotatedCenter = {
      kind: MeldKind.Chi,
      tiles: [
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
        {
          tileId: TileId.Man2,
          orientation: TableOpenMeldTileOrientation.CalledInPlane,
        },
        { tileId: TileId.Man3, orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    } satisfies TableOpenMeld;
    const uniformSpan = getOpenMeldSetSpanAlongPlayerRight(faceUpOnly.tiles);
    const rotatedSpan = getOpenMeldSetSpanAlongPlayerRight(withRotatedCenter.tiles);
    expect(rotatedSpan).toBeGreaterThan(uniformSpan);

    const center0 = getOpenMeldTileCenterOffsetAlongPlayerRightInSet(withRotatedCenter.tiles, 0);
    const center1 = getOpenMeldTileCenterOffsetAlongPlayerRightInSet(withRotatedCenter.tiles, 1);
    const center2 = getOpenMeldTileCenterOffsetAlongPlayerRightInSet(withRotatedCenter.tiles, 2);
    const centerDistance01 = center1 - center0;
    const centerDistance12 = center2 - center1;
    const minCenterDistance01 =
      getOpenMeldTileFootprintAlongPlayerRight(TableOpenMeldTileOrientation.FaceUp) * 0.5 +
      getOpenMeldTileFootprintAlongPlayerRight(TableOpenMeldTileOrientation.CalledInPlane) * 0.5;
    const minCenterDistance12 =
      getOpenMeldTileFootprintAlongPlayerRight(TableOpenMeldTileOrientation.CalledInPlane) * 0.5 +
      getOpenMeldTileFootprintAlongPlayerRight(TableOpenMeldTileOrientation.FaceUp) * 0.5;
    expect(centerDistance01).toBeGreaterThanOrEqual(minCenterDistance01 - 1e-6);
    expect(centerDistance12).toBeGreaterThanOrEqual(minCenterDistance12 - 1e-6);
    expect(centerDistance01).toBeLessThan(minCenterDistance01 + 0.01);
  });

  it('places the meld row outside the hand player-right edge', () => {
    const originalSeat = OriginalSeat.East;
    const seat = getCompassSeatWorldPosition(originalSeat);
    const normalHandSize = 14;
    const rightHandCenterAlongPlayerRight = getSeatHandSlotOffsetAlongPlayerRight(
      normalHandSize - 1,
      normalHandSize,
      true,
      normalHandSize,
    );
    const handPlayerRightEdge = rightHandCenterAlongPlayerRight + DISCARD_TILE_WORLD_WIDTH * 0.5;
    const meld: TableOpenMeld = {
      kind: MeldKind.Pon,
      tiles: [
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    };
    const firstMeldCenter = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      originalSeat,
      meld,
      0,
      [],
      normalHandSize,
    );
    const basis = getTableSeatViewBasisXZ(seat.x, seat.z);
    const offsetX = firstMeldCenter.x - seat.x;
    const offsetZ = firstMeldCenter.z - seat.z;
    const meldAlongPlayerRight = offsetX * basis.playerRight.x + offsetZ * basis.playerRight.z;
    const meldLeadingEdge = meldAlongPlayerRight - DISCARD_TILE_WORLD_WIDTH * 0.5;
    expect(meldLeadingEdge).toBeGreaterThan(handPlayerRightEdge - 1e-5);
  });

  it('keeps the first-called meld fixed in place once a later meld is called', () => {
    const originalSeat = OriginalSeat.East;
    const seat = getCompassSeatWorldPosition(originalSeat);
    const normalHandSize = 14;
    const firstMeld: TableOpenMeld = {
      kind: MeldKind.Pon,
      tiles: [
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    };
    const secondMeld: TableOpenMeld = {
      kind: MeldKind.Pon,
      tiles: [
        { tileId: TileId.Man9, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man9, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man9, orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    };

    // Right after the first meld is called: only it is on the table.
    const firstMeldAloneCenter = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      originalSeat,
      firstMeld,
      0,
      [],
      normalHandSize,
    );

    // After a second meld is called, the first meld is still placed with meldIndex 0 and no
    // melds called before it — its position must not change.
    const firstMeldAfterSecondCenter = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      originalSeat,
      firstMeld,
      0,
      [],
      normalHandSize,
    );
    expect(firstMeldAfterSecondCenter).toEqual(firstMeldAloneCenter);

    // The second meld (called after the first) fills inward, closer to the hand than the first —
    // the first-called meld stays anchored at the table corner, further from the hand.
    const secondMeldCenter = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      originalSeat,
      secondMeld,
      0,
      [firstMeld],
      normalHandSize,
    );
    const basis = getTableSeatViewBasisXZ(seat.x, seat.z);
    const firstAlongPlayerRight =
      (firstMeldAloneCenter.x - seat.x) * basis.playerRight.x +
      (firstMeldAloneCenter.z - seat.z) * basis.playerRight.z;
    const secondAlongPlayerRight =
      (secondMeldCenter.x - seat.x) * basis.playerRight.x +
      (secondMeldCenter.z - seat.z) * basis.playerRight.z;
    expect(secondAlongPlayerRight).toBeLessThan(firstAlongPlayerRight);
  });

  it('keeps the first-called meld fully player-right of the hand row', () => {
    const originalSeat = OriginalSeat.East;
    const seat = getCompassSeatWorldPosition(originalSeat);
    const normalHandSize = 14;
    const meld: TableOpenMeld = {
      kind: MeldKind.Pon,
      tiles: [
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    };
    const basis = getTableSeatViewBasisXZ(seat.x, seat.z);
    function alongPlayerRightOf(center: { x: number; z: number }): number {
      return (center.x - seat.x) * basis.playerRight.x + (center.z - seat.z) * basis.playerRight.z;
    }
    const meldCenter = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      originalSeat,
      meld,
      0,
      [],
      normalHandSize,
    );
    const rightHandAlongPlayerRight = getSeatHandSlotOffsetAlongPlayerRight(
      normalHandSize - 1,
      normalHandSize,
      true,
      normalHandSize,
    );
    const handPlayerRightEdge = rightHandAlongPlayerRight + DISCARD_TILE_WORLD_WIDTH * 0.5;
    const meldLeadingEdge = alongPlayerRightOf(meldCenter) - DISCARD_TILE_WORLD_WIDTH * 0.5;
    expect(meldLeadingEdge).toBeGreaterThanOrEqual(handPlayerRightEdge - 1e-5);
  });

  it('lays out ankan as four face-up footprints on one row', () => {
    const originalSeat = OriginalSeat.East;
    const seat = getCompassSeatWorldPosition(originalSeat);
    const normalHandSize = 14;
    const ankan: TableOpenMeld = {
      kind: MeldKind.Ankan,
      tiles: [
        {
          face: TableOpenMeldTileFace.HiddenCaramelUp,
          orientation: TableOpenMeldTileOrientation.FaceUp,
          isAddedBesideCalledTile: false,
        },
        {
          face: TableOpenMeldTileFace.Shown,
          tileId: TileId.Pin2,
          orientation: TableOpenMeldTileOrientation.FaceUp,
          isTsumogiri: false,
          isAddedBesideCalledTile: false,
        },
        {
          face: TableOpenMeldTileFace.Shown,
          tileId: TileId.Pin2,
          orientation: TableOpenMeldTileOrientation.FaceUp,
          isTsumogiri: false,
          isAddedBesideCalledTile: false,
        },
        {
          face: TableOpenMeldTileFace.HiddenCaramelUp,
          orientation: TableOpenMeldTileOrientation.FaceUp,
          isAddedBesideCalledTile: false,
        },
      ],
    };
    const basis = getTableSeatViewBasisXZ(seat.x, seat.z);
    function alongPlayerRightOf(center: { x: number; z: number }): number {
      return (center.x - seat.x) * basis.playerRight.x + (center.z - seat.z) * basis.playerRight.z;
    }
    function alongTowardSeatOf(center: { x: number; z: number }): number {
      return (center.x - seat.x) * basis.towardSeat.x + (center.z - seat.z) * basis.towardSeat.z;
    }
    const centers = ankan.tiles.map((unused, tileIndex) =>
      getOpenMeldTileCenterWorldXZ(
        seat.x,
        seat.z,
        originalSeat,
        ankan,
        tileIndex,
        [],
        normalHandSize,
      ),
    );
    const alongPlayerRight = centers.map(alongPlayerRightOf);
    const alongTowardSeat = centers.map(alongTowardSeatOf);
    expect(new Set(alongPlayerRight.map((value) => value.toFixed(4))).size).toBe(4);
    for (const towardSeat of alongTowardSeat) {
      expect(towardSeat).toBeCloseTo(alongTowardSeat[0]!, 1e-5);
    }
  });

  it('uses default toward-seat edge alignment (face-up back − ½ depth, rotated back − ½ width)', () => {
    const backEdge = 0;
    const faceUpCenter = getOpenMeldTileCenterAlongTowardSeat(
      backEdge,
      TableOpenMeldTileOrientation.FaceUp,
    );
    const rotatedCenter = getOpenMeldTileCenterAlongTowardSeat(
      backEdge,
      TableOpenMeldTileOrientation.CalledInPlane,
    );
    // Depth (face-up footprint) exceeds width, so the face-up half-offset is larger in magnitude.
    expect(rotatedCenter).toBeGreaterThan(faceUpCenter);
  });
});
