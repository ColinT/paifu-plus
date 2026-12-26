import { describe, expect, it } from 'vitest';
import { HandEndKind } from '@paifu/game-protocol';
import { OriginalSeat, type HandEndSummary } from '@paifu/riichi-core';
import { isLadderYonmaRenchanAfterHandEnd } from '../src/riichi/is-ladder-yonma-renchan-after-hand-end.js';
import { tonpuGameRuleset } from '../src/riichi/tonpu-ruleset.js';

const dealer = OriginalSeat.East;

const ryuukyoku = (tenpaiSeats: readonly OriginalSeat[]): HandEndSummary => ({
  kind: HandEndKind.Ryuukyoku,
  scoreDeltas: [0, 0, 0, 0],
  payments: [],
  tenpaiSeats: [...tenpaiSeats],
});

describe('isLadderYonmaRenchanAfterHandEnd', () => {
  it('renchan when dealer is tenpai on exhaustive draw', () => {
    expect(isLadderYonmaRenchanAfterHandEnd(ryuukyoku([dealer]), dealer)).toBe(true);
  });

  it('no renchan when dealer is noten on exhaustive draw', () => {
    expect(isLadderYonmaRenchanAfterHandEnd(ryuukyoku([OriginalSeat.South]), dealer)).toBe(false);
  });

  it('renchan when dealer wins by ron or tsumo', () => {
    expect(
      isLadderYonmaRenchanAfterHandEnd(
        {
          kind: HandEndKind.Ron,
          winner: dealer,
          loser: OriginalSeat.South,
          winningTileId: tonpuGameRuleset.tileset.catalog[0]!,
          scoreDeltas: [2000, -2000, 0, 0],
          payments: [],
          han: 1,
          fu: 30,
          scoreText: '1,000',
          yaku: [],
          winReveals: [],
        },
        dealer,
      ),
    ).toBe(true);
    expect(
      isLadderYonmaRenchanAfterHandEnd(
        {
          kind: HandEndKind.Tsumo,
          winner: dealer,
          winningTileId: tonpuGameRuleset.tileset.catalog[0]!,
          scoreDeltas: [2000, -700, -700, -700],
          payments: [],
          han: 1,
          fu: 30,
          scoreText: '1,000',
          yaku: [],
          winReveals: [],
        },
        dealer,
      ),
    ).toBe(true);
  });
});
