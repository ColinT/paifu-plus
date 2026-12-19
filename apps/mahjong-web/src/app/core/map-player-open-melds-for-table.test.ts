import { describe, expect, it } from 'vitest';
import {
  ConcealedTileVisibility,
  MeldKind,
  MeldedTileOrigin,
  OriginalSeat,
  PlayerRiichiDeclaration,
  type Meld,
  type Player,
} from '@paifu/game-protocol';
import { TableOpenMeldTileFace, TableOpenMeldTileOrientation } from '@paifu/playcanvas-table';
import { OpenCallTilePlacementMode } from '@paifu/rulesets';
import { TileId } from '@paifu/tiles';
import { mapPlayerOpenMeldsForTable } from './map-player-open-melds-for-table.js';

function createPlayerWithMelds(melds: readonly Meld[]): Player {
  return {
    originalSeat: OriginalSeat.East,
    playerId: 'test-player',
    displayName: 'Test',
    score: 25000,
    melds: [...melds],
    discards: [],
    concealedCount: 10,
    riichiDeclaration: PlayerRiichiDeclaration.None,
  };
}

describe('mapPlayerOpenMeldsForTable ankan', () => {
  it('maps owner ankan with unrotated row and caramel-up concealed outers', () => {
    const ankan: Meld = {
      kind: MeldKind.Ankan,
      tiles: [
        {
          origin: MeldedTileOrigin.FromHand,
          concealedTile: { kind: ConcealedTileVisibility.Hidden },
        },
        {
          origin: MeldedTileOrigin.FromHand,
          concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Pin2 },
        },
        {
          origin: MeldedTileOrigin.FromHand,
          concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Pin2 },
        },
        {
          origin: MeldedTileOrigin.FromHand,
          concealedTile: { kind: ConcealedTileVisibility.Hidden },
        },
      ],
    };
    const [tableMeld] = mapPlayerOpenMeldsForTable(
      createPlayerWithMelds([ankan]),
      OpenCallTilePlacementMode.SeatRelationRotated,
    );
    expect(tableMeld!.kind).toBe(MeldKind.Ankan);
    expect(tableMeld!.tiles[0]).toEqual({
      face: TableOpenMeldTileFace.Hidden,
      orientation: TableOpenMeldTileOrientation.FaceUp,
      isAddedBesideCalledTile: false,
    });
    expect(tableMeld!.tiles[1]).toEqual({
      face: TableOpenMeldTileFace.Shown,
      tileId: TileId.Pin2,
      orientation: TableOpenMeldTileOrientation.FaceUp,
      isTsumogiri: false,
      isAddedBesideCalledTile: false,
    });
    expect(tableMeld!.tiles[3]).toEqual({
      face: TableOpenMeldTileFace.Hidden,
      orientation: TableOpenMeldTileOrientation.FaceUp,
      isAddedBesideCalledTile: false,
    });
  });

  it('maps wire-hidden ankan inners as caramel-up face-down', () => {
    const ankan: Meld = {
      kind: MeldKind.Ankan,
      tiles: [
        {
          origin: MeldedTileOrigin.FromHand,
          concealedTile: { kind: ConcealedTileVisibility.Hidden },
        },
        {
          origin: MeldedTileOrigin.FromHand,
          concealedTile: { kind: ConcealedTileVisibility.Hidden },
        },
        {
          origin: MeldedTileOrigin.FromHand,
          concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Pin2 },
        },
        {
          origin: MeldedTileOrigin.FromHand,
          concealedTile: { kind: ConcealedTileVisibility.Hidden },
        },
      ],
    };
    const [tableMeld] = mapPlayerOpenMeldsForTable(
      createPlayerWithMelds([ankan]),
      OpenCallTilePlacementMode.SeatRelationRotated,
    );
    expect(tableMeld!.tiles[1]).toMatchObject({
      face: TableOpenMeldTileFace.Hidden,
      orientation: TableOpenMeldTileOrientation.FaceUp,
    });
  });
});
