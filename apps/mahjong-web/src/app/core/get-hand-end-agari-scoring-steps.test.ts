import { describe, expect, it } from 'vitest';
import { HandEndKind, OriginalSeat, type HandEnd } from '@paifu/game-protocol';
import { drawDiscardDemoRuleset } from '@paifu/rulesets';
import { getHandEndAgariScoringSteps } from './get-hand-end-agari-scoring-steps.js';

const dealer = OriginalSeat.East;

const baseRonHandEnd = (
  winner: OriginalSeat,
  loser: OriginalSeat,
): Extract<HandEnd, { kind: HandEndKind.Ron }> => ({
  kind: HandEndKind.Ron,
  winner,
  loser,
  winningTileId: 'man.1' as never,
  han: 1,
  fu: 30,
  scoreText: '1000',
  yaku: [],
  winReveals: [],
  scoreDeltas: [0, 0, 0, 0],
  payments: [],
});

describe('getHandEndAgariScoringSteps', () => {
  it('orders multi-ron winners shimocha → toimen → kamicha from the discarder', () => {
    const handEnd: HandEnd = {
      ...baseRonHandEnd(OriginalSeat.North, OriginalSeat.East),
      additionalRonWinners: [
        {
          winner: OriginalSeat.West,
          losingSeat: OriginalSeat.East,
          winningTileId: 'man.1' as never,
          han: 2,
          fu: 30,
          scoreText: '2000',
          yaku: [],
        },
        {
          winner: OriginalSeat.South,
          losingSeat: OriginalSeat.East,
          winningTileId: 'man.1' as never,
          han: 3,
          fu: 30,
          scoreText: '3000',
          yaku: [],
        },
      ],
    };

    const steps = getHandEndAgariScoringSteps(
      handEnd,
      dealer,
      [],
      drawDiscardDemoRuleset.seatCount,
    );
    expect(steps.map((step) => step.winner)).toEqual([
      OriginalSeat.South,
      OriginalSeat.West,
      OriginalSeat.North,
    ]);
  });
});
