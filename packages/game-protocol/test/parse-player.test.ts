import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import {
  ConcealedTileVisibility,
  MeldKind,
  MeldedTileOrigin,
  getTileCatalogMembership,
  parsePlayer,
} from '../src/index.js';

const catalog = getTileCatalogMembership([
  TileId.Man1,
  TileId.Man2,
  TileId.Man3,
  TileId.Man4,
  TileId.Man5,
]);

function fromHandShown(tileId: TileId): unknown {
  return {
    origin: MeldedTileOrigin.FromHand,
    concealedTile: { kind: ConcealedTileVisibility.Shown, tileId },
  };
}

function fromHandHidden(): unknown {
  return {
    origin: MeldedTileOrigin.FromHand,
    concealedTile: { kind: ConcealedTileVisibility.Hidden },
  };
}

function addedShown(tileId: TileId): unknown {
  return {
    origin: MeldedTileOrigin.Added,
    concealedTile: { kind: ConcealedTileVisibility.Shown, tileId },
  };
}

function fromDiscard(tileId: TileId, isTsumogiri: boolean, fromSeat: number): unknown {
  return { origin: MeldedTileOrigin.FromDiscard, tileId, isTsumogiri, fromSeat };
}

function basePlayerRecord(melds: readonly unknown[]): Record<string, unknown> {
  return {
    originalSeat: 'east',
    playerId: 'player-1',
    displayName: 'Player One',
    score: 25_000,
    isRiichi: false,
    melds,
    discards: [],
    concealedCount: 0,
  };
}

describe('parsePlayer melds', () => {
  it('parses a chi: two from-hand tiles and one from-discard tile', () => {
    const player = parsePlayer(
      basePlayerRecord([
        {
          kind: MeldKind.Chi,
          tiles: [
            fromHandShown(TileId.Man1),
            fromHandShown(TileId.Man2),
            fromDiscard(TileId.Man3, false, 1),
          ],
        },
      ]),
      catalog,
    );
    expect(player.melds).toEqual([
      {
        kind: MeldKind.Chi,
        tiles: [
          {
            origin: MeldedTileOrigin.FromHand,
            concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Man1 },
          },
          {
            origin: MeldedTileOrigin.FromHand,
            concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Man2 },
          },
          {
            origin: MeldedTileOrigin.FromDiscard,
            tileId: TileId.Man3,
            isTsumogiri: false,
            fromSeat: 1,
          },
        ],
      },
    ]);
  });

  it('parses a pon the same shape as a chi', () => {
    const player = parsePlayer(
      basePlayerRecord([
        {
          kind: MeldKind.Pon,
          tiles: [
            fromDiscard(TileId.Man1, true, 2),
            fromHandShown(TileId.Man1),
            fromHandShown(TileId.Man1),
          ],
        },
      ]),
      catalog,
    );
    expect(player.melds[0]!.kind).toBe(MeldKind.Pon);
    expect(player.melds[0]!.tiles).toHaveLength(3);
  });

  it('parses a daiminkan: three from-hand tiles and one from-discard tile', () => {
    const player = parsePlayer(
      basePlayerRecord([
        {
          kind: MeldKind.Daiminkan,
          tiles: [
            fromHandShown(TileId.Man1),
            fromHandShown(TileId.Man1),
            fromHandShown(TileId.Man1),
            fromDiscard(TileId.Man1, false, 3),
          ],
        },
      ]),
      catalog,
    );
    expect(player.melds[0]!.tiles).toHaveLength(4);
  });

  it('parses a kakan: the frozen original pon call plus one added tile', () => {
    const player = parsePlayer(
      basePlayerRecord([
        {
          kind: MeldKind.Kakan,
          tiles: [
            fromHandShown(TileId.Man1),
            fromHandShown(TileId.Man1),
            fromDiscard(TileId.Man1, false, 2),
            addedShown(TileId.Man1),
          ],
        },
      ]),
      catalog,
    );
    expect(player.melds[0]).toEqual({
      kind: MeldKind.Kakan,
      tiles: [
        {
          origin: MeldedTileOrigin.FromHand,
          concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Man1 },
        },
        {
          origin: MeldedTileOrigin.FromHand,
          concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Man1 },
        },
        {
          origin: MeldedTileOrigin.FromDiscard,
          tileId: TileId.Man1,
          isTsumogiri: false,
          fromSeat: 2,
        },
        {
          origin: MeldedTileOrigin.Added,
          concealedTile: { kind: ConcealedTileVisibility.Shown, tileId: TileId.Man1 },
        },
      ],
    });
  });

  it('parses an ankan: four from-hand tiles and no from-discard tile', () => {
    const player = parsePlayer(
      basePlayerRecord([
        {
          kind: MeldKind.Ankan,
          tiles: [
            fromHandShown(TileId.Man1),
            fromHandShown(TileId.Man1),
            fromHandShown(TileId.Man1),
            fromHandShown(TileId.Man1),
          ],
        },
      ]),
      catalog,
    );
    expect(player.melds[0]!.kind).toBe(MeldKind.Ankan);
    expect(player.melds[0]!.tiles.every((tile) => tile.origin === MeldedTileOrigin.FromHand)).toBe(
      true,
    );
  });

  it('parses an ankan kept fully hidden to this viewer until the hand wins', () => {
    const player = parsePlayer(
      basePlayerRecord([
        {
          kind: MeldKind.Ankan,
          tiles: [fromHandHidden(), fromHandHidden(), fromHandHidden(), fromHandHidden()],
        },
      ]),
      catalog,
    );
    expect(player.melds[0]!.tiles).toEqual([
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
        concealedTile: { kind: ConcealedTileVisibility.Hidden },
      },
      {
        origin: MeldedTileOrigin.FromHand,
        concealedTile: { kind: ConcealedTileVisibility.Hidden },
      },
    ]);
  });

  it('parses an ankan with the standard riichi mix of shown and hidden tiles', () => {
    const player = parsePlayer(
      basePlayerRecord([
        {
          kind: MeldKind.Ankan,
          tiles: [
            fromHandShown(TileId.Man1),
            fromHandHidden(),
            fromHandHidden(),
            fromHandShown(TileId.Man1),
          ],
        },
      ]),
      catalog,
    );
    const [firstTile, secondTile, thirdTile, fourthTile] = player.melds[0]!.tiles;
    expect(firstTile!.concealedTile).toEqual({
      kind: ConcealedTileVisibility.Shown,
      tileId: TileId.Man1,
    });
    expect(secondTile!.concealedTile).toEqual({ kind: ConcealedTileVisibility.Hidden });
    expect(thirdTile!.concealedTile).toEqual({ kind: ConcealedTileVisibility.Hidden });
    expect(fourthTile!.concealedTile).toEqual({
      kind: ConcealedTileVisibility.Shown,
      tileId: TileId.Man1,
    });
  });

  it('rejects a from-discard tile not in the catalog', () => {
    expect(() =>
      parsePlayer(
        basePlayerRecord([
          {
            kind: MeldKind.Pon,
            tiles: [
              fromDiscard(TileId.Sou1, false, 0),
              fromHandShown(TileId.Man1),
              fromHandShown(TileId.Man1),
            ],
          },
        ]),
        catalog,
      ),
    ).toThrow();
  });

  it('rejects an unknown meld tile origin', () => {
    expect(() =>
      parsePlayer(
        basePlayerRecord([
          { kind: MeldKind.Pon, tiles: [{ origin: 'unknown', tileId: TileId.Man1 }] },
        ]),
        catalog,
      ),
    ).toThrow();
  });
});
