import { describe, expect, it } from 'vitest';
import { MeldKind } from '@paifu/game-protocol';
import { buildWinMatchContext, isDoubleRiichi, Suit } from '@paifu/riichi-core';
import { kyokuForAgari, suitedId } from './helpers.js';

describe('isDoubleRiichi', () => {
  it('allows other players to have discarded', () => {
    const winningTile = suitedId(Suit.Pin, 2);
    const state = kyokuForAgari({
      winner: 1,
      concealed: [winningTile, suitedId(Suit.Man, 2), suitedId(Suit.Man, 3)],
      winningTile,
      isTsumo: false,
      lastDiscardSeat: 0,
    });
    state.players[0].discards.push({ tile: suitedId(Suit.Man, 9), tsumogiri: false });
    state.players[0].discards.push({ tile: suitedId(Suit.Man, 8), tsumogiri: false });
    state.players[1].riichi = true;
    state.players[1].discards = [{ tile: winningTile, tsumogiri: false }];

    const match = buildWinMatchContext(state, 1, winningTile, { kind: 'ron', loser: 0 });
    expect(isDoubleRiichi(match)).toBe(true);
  });

  it('rejects when any seat has called', () => {
    const winningTile = suitedId(Suit.Pin, 2);
    const state = kyokuForAgari({
      winner: 1,
      concealed: [winningTile, suitedId(Suit.Man, 2), suitedId(Suit.Man, 3)],
      winningTile,
      isTsumo: false,
      lastDiscardSeat: 0,
    });
    state.players[1].riichi = true;
    state.players[1].discards = [{ tile: winningTile, tsumogiri: false }];
    state.players[2].melds.push({
      kind: MeldKind.Pon,
      tiles: [suitedId(Suit.Sou, 1), suitedId(Suit.Sou, 1), suitedId(Suit.Sou, 1)],
      fromSeat: 0,
      calledTile: suitedId(Suit.Sou, 1),
    });

    const match = buildWinMatchContext(state, 1, winningTile, { kind: 'ron', loser: 0 });
    expect(isDoubleRiichi(match)).toBe(false);
  });

  it('rejects when winner has discarded more than once', () => {
    const winningTile = suitedId(Suit.Pin, 2);
    const state = kyokuForAgari({
      winner: 1,
      concealed: [winningTile],
      winningTile,
      isTsumo: true,
    });
    state.players[1].riichi = true;
    state.players[1].discards = [
      { tile: suitedId(Suit.Man, 2), tsumogiri: false },
      { tile: suitedId(Suit.Man, 3), tsumogiri: false },
    ];

    const match = buildWinMatchContext(state, 1, winningTile, { kind: 'tsumo' });
    expect(isDoubleRiichi(match)).toBe(false);
  });
});
