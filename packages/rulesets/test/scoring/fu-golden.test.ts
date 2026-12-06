import { describe, expect, it } from 'vitest';
import { MeldKind, Yaku } from '@paifu/game-protocol';
import { Suit } from '@paifu/riichi-core';
import { honorTileId, scoreLadderAgari, suitedId } from './helpers.js';
import { Honor } from '@paifu/riichi-core';

describe('fu golden via scoreWin', () => {
  it('tanyao open ron is 30 fu minimum', () => {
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
    expect(r.fu).toBe(30);
    expect(r.base).toBe(240);
  });

  it('open pon tanki ron is at least 30 fu', () => {
    const pin2 = suitedId(Suit.Pin, 2);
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
        pin2,
      ],
      melds: [
        {
          type: MeldKind.Pon,
          tiles: [suitedId(Suit.Pin, 3), suitedId(Suit.Pin, 3), suitedId(Suit.Pin, 3)],
        },
      ],
      winningTile: pin2,
      isTsumo: false,
      lastDiscardSeat: 2,
    });
    expect(r.valid).toBe(true);
    expect(r.fu).toBe(30);
  });

  it('chiitoitsu is 25 fu', () => {
    const r = scoreLadderAgari({
      concealed: [
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 4),
        suitedId(Suit.Man, 4),
        suitedId(Suit.Pin, 5),
        suitedId(Suit.Pin, 5),
        suitedId(Suit.Pin, 6),
        suitedId(Suit.Pin, 6),
        suitedId(Suit.Sou, 7),
        suitedId(Suit.Sou, 7),
        suitedId(Suit.Sou, 8),
      ],
      winningTile: suitedId(Suit.Sou, 8),
      isTsumo: true,
    });
    expect(r.valid).toBe(true);
    expect(r.yaku.some((line) => line.yaku === Yaku.SevenPairs)).toBe(true);
    expect(r.fu).toBe(25);
  });

  it('menzen ron seat-wind pair is 40 fu via scoreWin', () => {
    const south = honorTileId(Honor.South);
    const r = scoreLadderAgari({
      concealed: [
        suitedId(Suit.Man, 2),
        suitedId(Suit.Man, 3),
        suitedId(Suit.Man, 4),
        suitedId(Suit.Pin, 4),
        suitedId(Suit.Pin, 5),
        suitedId(Suit.Pin, 6),
        suitedId(Suit.Sou, 2),
        suitedId(Suit.Sou, 3),
        suitedId(Suit.Sou, 4),
        suitedId(Suit.Pin, 7),
        suitedId(Suit.Pin, 8),
        suitedId(Suit.Pin, 9),
        south,
      ],
      winningTile: south,
      isTsumo: false,
      lastDiscardSeat: 2,
      riichi: true,
    });
    expect(r.valid).toBe(true);
    expect(r.fu).toBe(40);
  });

  it('double-wind pair dealer East round East-1 menzen ron', () => {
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
        suitedId(Suit.Sou, 2),
        suitedId(Suit.Sou, 3),
        suitedId(Suit.Sou, 4),
        suitedId(Suit.Pin, 7),
        suitedId(Suit.Pin, 8),
        suitedId(Suit.Pin, 9),
        east,
      ],
      winningTile: east,
      isTsumo: false,
      lastDiscardSeat: 2,
      riichi: true,
    });
    expect(r.valid).toBe(true);
    expect(r.fu).toBe(40);
  });
});
