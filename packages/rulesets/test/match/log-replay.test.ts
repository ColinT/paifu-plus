import { describe, expect, it } from 'vitest';
import { KyokuTurnPhase } from '@paifu/game-protocol';
import { ladderRuleset } from '../../src/rulesets/ladder.js';
import { OriginalSeat } from '@paifu/riichi-core';
import { omoteDoraFromLog } from '../../src/ladder/match/ladder-dora-from-log.js';

describe('match log replay', () => {
  it('starts from deal and projects discard phase', () => {
    const engine = ladderRuleset.matchEngine!;
    const started = engine.startMatch(
      {
        seed: 'golden-log-1',
        startingScores: new Map([
          [OriginalSeat.East, 25000],
          [OriginalSeat.South, 25000],
          [OriginalSeat.West, 25000],
          [OriginalSeat.North, 25000],
        ]),
      },
      ladderRuleset,
    );
    const record = { ...started.record, kyokuLog: [...started.events] };
    const kyoku = engine.project(record, ladderRuleset);
    expect(kyoku.phase === KyokuTurnPhase.Draw || kyoku.phase === KyokuTurnPhase.Discard).toBe(
      true,
    );
    expect(kyoku.players[0]!.concealed.length).toBeGreaterThanOrEqual(13);
  });

  it('reads omote dora from deal log', () => {
    const engine = ladderRuleset.matchEngine!;
    const started = engine.startMatch(
      {
        seed: 'golden-dora',
        startingScores: new Map([
          [OriginalSeat.East, 25000],
          [OriginalSeat.South, 25000],
          [OriginalSeat.West, 25000],
          [OriginalSeat.North, 25000],
        ]),
      },
      ladderRuleset,
    );
    const record = { ...started.record, kyokuLog: [...started.events] };
    const omote = omoteDoraFromLog(record);
    expect(omote.length).toBeGreaterThanOrEqual(1);
  });
});
