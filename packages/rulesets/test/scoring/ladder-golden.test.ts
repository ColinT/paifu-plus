import { describe, expect, it } from 'vitest';
import { MeldKind, Yaku } from '@paifu/game-protocol';
import { detectYaku, Honor, SetKind, Suit, TileIdentity, WaitType } from '@paifu/riichi-core';
import { buildAgariHandView } from '../../src/scoring/build-agari-hand-view.js';
import { honorTileId, kyokuForAgari, ladder, scoreLadderAgari, suitedId } from './helpers.js';

const Haku = () => honorTileId(Honor.Haku);

describe('ladder golden scoring', () => {
  it('riichi + pinfu + menzen tsumo (3 han 20 fu)', () => {
    const r = scoreLadderAgari({
      concealed: [
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 4),
        suitedId(Suit.Pin, 4),
        suitedId(Suit.Pin, 5),
        suitedId(Suit.Pin, 6),
        suitedId(Suit.Pin, 6),
        suitedId(Suit.Pin, 7),
        suitedId(Suit.Pin, 8),
        suitedId(Suit.Sou, 2),
        suitedId(Suit.Sou, 3),
        suitedId(Suit.Man, 9),
        suitedId(Suit.Man, 9),
      ],
      winningTile: suitedId(Suit.Sou, 4),
      isTsumo: true,
      riichi: true,
    });
    expect(r.valid).toBe(true);
    const kinds = r.yaku.map((line) => line.yaku);
    expect(kinds).toContain(Yaku.Riichi);
    expect(kinds).toContain(Yaku.Pinfu);
    expect(kinds).toContain(Yaku.ClosedTsumo);
    const shapeHan = r.yaku
      .filter((line) => line.yaku !== Yaku.Dora)
      .reduce((sum, line) => sum + line.han, 0);
    expect(shapeHan).toBe(3);
    expect(r.fu).toBe(20);
    expect(r.base).toBe(640);
  });

  it('tanyao open ron', () => {
    const r = scoreLadderAgari({
      concealed: [
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 4),
        suitedId(Suit.Man, 5),
        suitedId(Suit.Man, 6),
        suitedId(Suit.Man, 7),
        suitedId(Suit.Sou, 4),
        suitedId(Suit.Sou, 5),
        suitedId(Suit.Sou, 6),
        suitedId(Suit.Pin, 2),
      ],
      melds: [
        {
          type: MeldKind.Pon,
          tiles: [suitedId(Suit.Pin, 3), suitedId(Suit.Pin, 3), suitedId(Suit.Pin, 3)],
        },
      ],
      winningTile: suitedId(Suit.Pin, 2),
      isTsumo: false,
      lastDiscardSeat: 2,
    });
    expect(r.valid).toBe(true);
    expect(r.yaku.some((line) => line.yaku === Yaku.AllSimples)).toBe(true);
  });

  it('shousangen does not stack dragon yakuhai', () => {
    const catalog = ladder.tileset.catalog;
    const haku = Haku();
    const chun = catalog.representativeForIdentity(TileIdentity.Chun);
    const hatsu = catalog.representativeForIdentity(TileIdentity.Hatsu);
    const r = scoreLadderAgari({
      concealed: [
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 4),
        suitedId(Suit.Pin, 5),
        suitedId(Suit.Pin, 6),
        hatsu,
        hatsu,
      ],
      melds: [
        { type: MeldKind.Pon, tiles: [haku, haku, haku] },
        { type: MeldKind.Pon, tiles: [chun, chun, chun] },
      ],
      winningTile: suitedId(Suit.Pin, 7),
      isTsumo: true,
    });
    expect(r.valid).toBe(true);
    const dragonLines = r.yaku.filter((line) => line.yaku === Yaku.DragonTriplet);
    expect(dragonLines.length).toBe(0);
    expect(r.yaku.some((line) => line.yaku === Yaku.LittleThreeDragons)).toBe(true);
    const shapeHan = r.yaku
      .filter((line) => line.yaku !== Yaku.Dora)
      .reduce((sum, line) => sum + line.han, 0);
    expect(shapeHan).toBeGreaterThanOrEqual(2);
  });

  it('two dragon pons without shousangen emit two dragon yakuhai lines', () => {
    const catalog = ladder.tileset.catalog;
    const haku = Haku();
    const chun = catalog.representativeForIdentity(TileIdentity.Chun);
    const r = scoreLadderAgari({
      concealed: [
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 4),
        suitedId(Suit.Pin, 5),
        suitedId(Suit.Pin, 6),
        suitedId(Suit.Pin, 8),
        suitedId(Suit.Pin, 8),
      ],
      melds: [
        { type: MeldKind.Pon, tiles: [haku, haku, haku] },
        { type: MeldKind.Pon, tiles: [chun, chun, chun] },
      ],
      winningTile: suitedId(Suit.Pin, 7),
      isTsumo: true,
    });
    expect(r.valid).toBe(true);
    const dragonLines = r.yaku.filter((line) => line.yaku === Yaku.DragonTriplet);
    expect(dragonLines.length).toBe(2);
    expect(r.yaku.some((line) => line.yaku === Yaku.LittleThreeDragons)).toBe(false);
  });

  it('dealer double wind pon emits seat and prevalent wind lines', () => {
    const east = honorTileId(Honor.East);
    const r = scoreLadderAgari({
      winner: 0,
      dealerSeat: 0,
      round: 0,
      concealed: [
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 4),
        suitedId(Suit.Pin, 4),
        suitedId(Suit.Pin, 5),
        suitedId(Suit.Pin, 6),
        suitedId(Suit.Sou, 7),
        suitedId(Suit.Sou, 8),
        suitedId(Suit.Sou, 9),
        suitedId(Suit.Sou, 5),
      ],
      melds: [{ type: MeldKind.Pon, tiles: [east, east, east] }],
      winningTile: suitedId(Suit.Sou, 5),
      isTsumo: true,
    });
    expect(r.valid).toBe(true);
    expect(r.yaku.some((line) => line.yaku === Yaku.SeatWind)).toBe(true);
    expect(r.yaku.some((line) => line.yaku === Yaku.PrevalentWind)).toBe(true);
  });

  it('daisangen yakuman does not emit standard dragon yakuhai', () => {
    const haku = Haku();
    const hatsu = honorTileId(Honor.Hatsu);
    const chun = ladder.tileset.catalog.representativeForIdentity(TileIdentity.Chun);
    const r = scoreLadderAgari({
      concealed: [
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 4),
        suitedId(Suit.Sou, 5),
      ],
      melds: [
        { type: MeldKind.Pon, tiles: [haku, haku, haku] },
        { type: MeldKind.Pon, tiles: [hatsu, hatsu, hatsu] },
        { type: MeldKind.Pon, tiles: [chun, chun, chun] },
      ],
      winningTile: suitedId(Suit.Sou, 5),
      isTsumo: false,
      lastDiscardSeat: 2,
    });
    expect(r.valid).toBe(true);
    expect(r.yaku.some((line) => line.yaku === Yaku.BigThreeDragons)).toBe(true);
    expect(r.yaku.some((line) => line.yaku === Yaku.DragonTriplet)).toBe(false);
    expect(r.limitName).not.toBeNull();
  });

  it('junchan without honors does not also count chanta', () => {
    const r = scoreLadderAgari({
      concealed: [
        suitedId(Suit.Man, 1),
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 7),
        suitedId(Suit.Man, 8),
        suitedId(Suit.Man, 9),
        suitedId(Suit.Pin, 1),
        suitedId(Suit.Pin, 2),
        suitedId(Suit.Pin, 3),
        suitedId(Suit.Pin, 7),
        suitedId(Suit.Pin, 8),
        suitedId(Suit.Pin, 9),
        suitedId(Suit.Sou, 1),
      ],
      winningTile: suitedId(Suit.Sou, 1),
      isTsumo: true,
    });
    expect(r.valid).toBe(true);
    expect(r.yaku.some((line) => line.yaku === Yaku.Junchan)).toBe(true);
    expect(r.yaku.some((line) => line.yaku === Yaku.Chanta)).toBe(false);
  });

  it('ryanpeikou wins over iipeikou in composition when both detectors match', () => {
    const winningTile = suitedId(Suit.Sou, 9);
    const state = kyokuForAgari({
      concealed: [],
      winningTile,
      isTsumo: true,
      riichi: true,
    });
    const hand = buildAgariHandView({
      state,
      winner: 1,
      isTsumo: true,
      winningTile,
    });
    const parsed = {
      sets: [
        { kind: SetKind.Sequence, anchor: TileIdentity.M1, open: false },
        { kind: SetKind.Sequence, anchor: TileIdentity.M1, open: false },
        { kind: SetKind.Sequence, anchor: TileIdentity.P4, open: false },
        { kind: SetKind.Sequence, anchor: TileIdentity.P4, open: false },
      ],
      pair: TileIdentity.S9,
      waitType: WaitType.Tanki,
      winningTile: TileIdentity.S9,
    };
    const { lines } = detectYaku(parsed, hand, true, ladder.yakuScoring, ladder.scoringShape);
    expect(lines.some((line) => line.yaku === Yaku.Ryanpeikou)).toBe(true);
    expect(lines.some((line) => line.yaku === Yaku.Iipeikou)).toBe(false);
  });

  it('iipeikou with a single identical sequence pair', () => {
    const r = scoreLadderAgari({
      concealed: [
        suitedId(Suit.Man, 1),
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 1),
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Pin, 4),
        suitedId(Suit.Pin, 5),
        suitedId(Suit.Pin, 6),
        suitedId(Suit.Sou, 7),
        suitedId(Suit.Sou, 8),
        suitedId(Suit.Sou, 9),
        suitedId(Suit.Sou, 9),
      ],
      winningTile: suitedId(Suit.Sou, 9),
      isTsumo: true,
      riichi: true,
    });
    expect(r.valid).toBe(true);
    expect(r.yaku.some((line) => line.yaku === Yaku.Iipeikou)).toBe(true);
    expect(r.yaku.some((line) => line.yaku === Yaku.Ryanpeikou)).toBe(false);
  });

  it('invalid when no composed yaku', () => {
    const r = scoreLadderAgari({
      concealed: [
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 5),
        suitedId(Suit.Man, 6),
        suitedId(Suit.Man, 7),
        suitedId(Suit.Pin, 2),
        suitedId(Suit.Pin, 3),
        suitedId(Suit.Pin, 5),
        suitedId(Suit.Pin, 6),
        suitedId(Suit.Pin, 7),
        suitedId(Suit.Sou, 2),
        suitedId(Suit.Sou, 3),
        suitedId(Suit.Sou, 5),
      ],
      winningTile: suitedId(Suit.Sou, 4),
      isTsumo: false,
      lastDiscardSeat: 2,
    });
    expect(r.valid).toBe(false);
  });
});
