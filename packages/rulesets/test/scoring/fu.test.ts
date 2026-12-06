import { describe, expect, it } from 'vitest';
import { Wind } from '@paifu/game-protocol';
import {
  ScoringTile,
  SetKind,
  WaitType,
  windToScoringTile,
  type AgariHandView,
  type FullSet,
} from '@paifu/riichi-core';
import { ladderFuScoring } from '../../src/ladder/ladder-fu-scoring.js';

function handView(isTsumo: boolean, winds?: { seat: Wind; round: Wind }): AgariHandView {
  return {
    kyoku: {} as AgariHandView['kyoku'],
    winner: 1,
    tileCatalog: {} as AgariHandView['tileCatalog'],
    concealed: [],
    melds: [],
    winningTile: 0 as AgariHandView['winningTile'],
    isTsumo,
    seatWind: winds?.seat ?? Wind.South,
    roundWind: winds?.round ?? Wind.East,
  };
}

function standardFu(
  sets: FullSet[],
  pair: ScoringTile,
  wait: WaitType,
  hand: AgariHandView,
  menzen: boolean,
): number {
  return ladderFuScoring.fuForStandardHand({ sets, pair, wait, hand, menzen });
}

describe('ladder fu scoring', () => {
  it('shanpon wait adds 0 fu (same as ryanmen)', () => {
    const sets: FullSet[] = [
      { kind: SetKind.Triplet, anchor: ScoringTile.P5, open: true },
      { kind: SetKind.Triplet, anchor: ScoringTile.M2, open: false },
      { kind: SetKind.Triplet, anchor: ScoringTile.M5, open: false },
      { kind: SetKind.Triplet, anchor: ScoringTile.M8, open: false },
    ];
    const pair = ScoringTile.P2;
    const view = handView(true);
    const without = standardFu(sets, pair, WaitType.Ryanmen, view, true);
    const withShanpon = standardFu(sets, pair, WaitType.Shanpon, view, true);
    expect(withShanpon).toBe(without);
  });

  it('pinfu menzen tsumo stays 20 fu', () => {
    const sets: FullSet[] = [
      { kind: SetKind.Sequence, anchor: ScoringTile.M2, open: false },
      { kind: SetKind.Sequence, anchor: ScoringTile.P4, open: false },
      { kind: SetKind.Sequence, anchor: ScoringTile.S2, open: false },
      { kind: SetKind.Sequence, anchor: ScoringTile.P6, open: false },
    ];
    const fu = standardFu(sets, ScoringTile.M9, WaitType.Ryanmen, handView(true), true);
    expect(fu).toBe(20);
  });

  it('menzen ron with seat-wind pair is 40 fu (not pinfu)', () => {
    const sets: FullSet[] = [
      { kind: SetKind.Sequence, anchor: ScoringTile.M2, open: false },
      { kind: SetKind.Sequence, anchor: ScoringTile.P4, open: false },
      { kind: SetKind.Sequence, anchor: ScoringTile.S2, open: false },
      { kind: SetKind.Sequence, anchor: ScoringTile.P6, open: false },
    ];
    const view = handView(false);
    const fu = standardFu(sets, windToScoringTile(view.seatWind), WaitType.Ryanmen, view, true);
    expect(fu).toBe(40);
  });

  it('double-wind pair uses ladder doubleWindPairFu (4)', () => {
    const sets: FullSet[] = [
      { kind: SetKind.Sequence, anchor: ScoringTile.M2, open: false },
      { kind: SetKind.Sequence, anchor: ScoringTile.P4, open: false },
      { kind: SetKind.Sequence, anchor: ScoringTile.S2, open: false },
      { kind: SetKind.Sequence, anchor: ScoringTile.P6, open: false },
    ];
    const view = handView(false, { seat: Wind.East, round: Wind.East });
    const fu = standardFu(sets, windToScoringTile(Wind.East), WaitType.Ryanmen, view, true);
    expect(fu).toBe(40);
  });
});
