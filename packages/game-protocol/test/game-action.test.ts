import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import {
  DiscardSource,
  GameActionKind,
  getTileCatalogMembership,
  parseGameAction,
  parseGameActionInCatalog,
} from '../src/index.js';

const catalog = getTileCatalogMembership([
  TileId.Man1,
  TileId.Man2,
  TileId.Man3,
  TileId.Man4,
  TileId.Man5,
  TileId.Man5Red,
]);

function meldTile(
  tileId: TileId,
  isCalledTile: boolean,
  isConcealedFromOtherPlayers = false,
  isAddedTile = false,
): unknown {
  return { tileId, isCalledTile, isAddedTile, isConcealedFromOtherPlayers };
}

describe('parseGameAction', () => {
  it('parses a discard', () => {
    const raw = {
      kind: GameActionKind.Discard,
      tileId: TileId.Man1,
      source: DiscardSource.Tsumogiri,
    };
    expect(parseGameAction(raw)).toEqual({
      kind: GameActionKind.Discard,
      tileId: TileId.Man1,
      source: DiscardSource.Tsumogiri,
    });
  });

  it('parses a pon with its tiles array', () => {
    const raw = {
      kind: GameActionKind.Pon,
      tiles: [
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, true),
      ],
    };
    expect(parseGameAction(raw)).toEqual({
      kind: GameActionKind.Pon,
      tiles: [
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, true),
      ],
    });
  });

  it('parses a chi with its tiles array', () => {
    const raw = {
      kind: GameActionKind.Chi,
      tiles: [
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man2, false),
        meldTile(TileId.Man3, true),
      ],
    };
    expect(parseGameAction(raw)).toEqual({
      kind: GameActionKind.Chi,
      tiles: [
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man2, false),
        meldTile(TileId.Man3, true),
      ],
    });
  });

  it('parses an ankan with 4 concealed tiles, 2 hidden from other players', () => {
    const raw = {
      kind: GameActionKind.Ankan,
      tiles: [
        meldTile(TileId.Man1, false, true),
        meldTile(TileId.Man1, false, false),
        meldTile(TileId.Man1, false, false),
        meldTile(TileId.Man1, false, true),
      ],
    };
    expect(parseGameAction(raw)).toEqual({
      kind: GameActionKind.Ankan,
      tiles: [
        meldTile(TileId.Man1, false, true),
        meldTile(TileId.Man1, false, false),
        meldTile(TileId.Man1, false, false),
        meldTile(TileId.Man1, false, true),
      ],
    });
  });

  it('parses a daiminkan with 3 concealed tiles and the called tile', () => {
    const raw = {
      kind: GameActionKind.Daiminkan,
      tiles: [
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, true),
      ],
    };
    expect(parseGameAction(raw)).toEqual({
      kind: GameActionKind.Daiminkan,
      tiles: [
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, true),
      ],
    });
  });

  it('parses a kakan with the embedded pon tiles and the added tile', () => {
    const raw = {
      kind: GameActionKind.Kakan,
      tiles: [
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, true),
        meldTile(TileId.Man1, false, false, true),
      ],
    };
    expect(parseGameAction(raw)).toEqual({
      kind: GameActionKind.Kakan,
      tiles: [
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, false),
        meldTile(TileId.Man1, true),
        meldTile(TileId.Man1, false, false, true),
      ],
    });
  });

  it('rejects a pon whose tiles array has the wrong length', () => {
    expect(() =>
      parseGameAction({ kind: GameActionKind.Pon, tiles: [meldTile(TileId.Man1, false)] }),
    ).toThrow();
  });

  it('rejects a meld tile entry missing isCalledTile', () => {
    expect(() =>
      parseGameAction({
        kind: GameActionKind.Kakan,
        tiles: [{ tileId: TileId.Man1, isConcealedFromOtherPlayers: false }],
      }),
    ).toThrow();
  });
});

describe('parseGameActionInCatalog', () => {
  it('accepts a pon whose tiles are all in the snapshot tile catalog', () => {
    const raw = {
      kind: GameActionKind.Pon,
      tiles: [
        meldTile(TileId.Man5, false),
        meldTile(TileId.Man5, false),
        meldTile(TileId.Man5Red, true),
      ],
    };
    expect(parseGameActionInCatalog(raw, catalog)).toEqual({
      kind: GameActionKind.Pon,
      tiles: [
        meldTile(TileId.Man5, false),
        meldTile(TileId.Man5, false),
        meldTile(TileId.Man5Red, true),
      ],
    });
  });

  it('rejects a meld tile id not present in the snapshot tile catalog', () => {
    const raw = {
      kind: GameActionKind.Chi,
      tiles: [
        meldTile(TileId.Pin1, false),
        meldTile(TileId.Man2, false),
        meldTile(TileId.Man3, true),
      ],
    };
    expect(() => parseGameActionInCatalog(raw, catalog)).toThrow();
  });
});
