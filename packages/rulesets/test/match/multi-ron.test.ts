import { describe, expect, it } from 'vitest';
import { GameActionKind, HandEndKind, KyokuTurnPhase, MeldKind } from '@paifu/game-protocol';
import {
  applyClaimWindowResponse,
  claimWindowResponded,
} from '../../src/ladder/match/ladder-claim-window.js';
import { Suit } from '@paifu/riichi-core';
import { kyokuForAgari, suitedId } from '../scoring/helpers.js';
import { ladderRuleset } from '../../src/rulesets/ladder.js';

const ruleset = ladderRuleset;

describe('ladder claim window multi-ron', () => {
  it('keeps claim window open after first ron until all seats respond', () => {
    const winningTile = suitedId(Suit.Pin, 2);
    const melds = [
      {
        type: MeldKind.Pon,
        tiles: [suitedId(Suit.Pin, 3), suitedId(Suit.Pin, 3), suitedId(Suit.Pin, 3)],
      },
    ];
    const concealed = [
      suitedId(Suit.Man, 2),
      suitedId(Suit.Man, 3),
      suitedId(Suit.Man, 4),
      suitedId(Suit.Man, 5),
      suitedId(Suit.Man, 6),
      suitedId(Suit.Man, 7),
      suitedId(Suit.Sou, 4),
      suitedId(Suit.Sou, 5),
      suitedId(Suit.Sou, 6),
      winningTile,
    ];

    const state = kyokuForAgari({
      winner: 1,
      concealed,
      melds,
      winningTile,
      isTsumo: false,
      lastDiscardSeat: 0,
    });
    state.players[2] = {
      ...state.players[1],
      seat: 2,
      playerId: 'p2',
      displayName: 'P2',
      concealed: [...state.players[1].concealed],
      melds: state.players[1].melds.map((meld) => ({ ...meld, tiles: [...meld.tiles] })),
    };
    state.phase = KyokuTurnPhase.ClaimWindow;
    state.lastDiscard = { tile: winningTile, seat: 0 };
    state.turnSeat = null;

    const first = applyClaimWindowResponse(state, 1, { kind: GameActionKind.Ron }, ruleset);
    expect(first.error).toBeUndefined();
    expect(first.state.phase).toBe(KyokuTurnPhase.ClaimWindow);
    expect(claimWindowResponded(first.state, 1)).toBe(true);

    const second = applyClaimWindowResponse(first.state, 2, { kind: GameActionKind.Ron }, ruleset);
    expect(second.error).toBeUndefined();
    expect(second.state.phase).toBe(KyokuTurnPhase.ClaimWindow);

    const third = applyClaimWindowResponse(second.state, 3, { kind: GameActionKind.Pass }, ruleset);
    expect(third.error).toBeUndefined();
    expect(third.state.phase).toBe(KyokuTurnPhase.Ended);
    expect(third.state.handEnd?.kind).toBe(HandEndKind.Ron);
    if (third.state.handEnd?.kind !== HandEndKind.Ron) return;
    expect(third.state.handEnd.additionalRonWinners?.length).toBe(1);
  });

  it('honba ron surcharge comes from ruleset matchPayments', () => {
    const payments = ruleset.matchPayments;
    expect(payments.honbaRonFromLoser).toBe(300);
    const { deltas } = payments.agariDeltas({
      winner: 1,
      from: 0,
      dealerSeat: 0,
      isTsumo: false,
      base: 1000,
      honba: 2,
      sticks: 0,
    });
    expect(deltas[0]).toBeLessThan(0);
    expect(deltas[1]).toBeGreaterThan(0);
    expect(Math.abs(deltas[0])).toBe(4000 + 2 * 300);
  });

  it('exhaustive draw pool comes from ruleset matchPayments', () => {
    const deltas = ruleset.matchPayments.exhaustiveDrawDeltas([true, true, false, false]);
    expect(deltas[0]).toBe(1500);
    expect(deltas[2]).toBe(-1500);
  });
});
