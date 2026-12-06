import { describe, expect, it } from 'vitest';
import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import { OriginalSeat } from '@paifu/riichi-core';
import {
  actionRoundParticipation,
  completeBeatResponses,
  isBeatReady,
  requiredResponders,
} from '../../src/ladder/match/ladder-action-round.js';
import { ladderRuleset } from '../../src/rulesets/ladder.js';

const engine = ladderRuleset.matchEngine!;
const ruleset = ladderRuleset;

describe('action round participation', () => {
  it('only dealer is required on the opening beat after deal', () => {
    const started = engine.startMatch(
      {
        seed: 'action-round-open',
        startingScores: new Map([
          [OriginalSeat.East, 25000],
          [OriginalSeat.South, 25000],
          [OriginalSeat.West, 25000],
          [OriginalSeat.North, 25000],
        ]),
      },
      ruleset,
    );
    const record = { ...started.record, kyokuLog: [...started.events] };
    const required = requiredResponders(record, ruleset);
    expect(required).toEqual([OriginalSeat.East]);
    expect(actionRoundParticipation(record, OriginalSeat.South, ruleset)).toBe('omit');
  });

  it('isBeatReady waits for all required seats', () => {
    const started = engine.startMatch(
      {
        seed: 'action-round-ready',
        startingScores: new Map([
          [OriginalSeat.East, 25000],
          [OriginalSeat.South, 25000],
          [OriginalSeat.West, 25000],
          [OriginalSeat.North, 25000],
        ]),
      },
      ruleset,
    );
    const record = { ...started.record, kyokuLog: [...started.events] };
    expect(isBeatReady(record, new Map(), ruleset)).toBe(false);

    const state = engine.project(record, ruleset);
    expect(state.phase === KyokuTurnPhase.Draw || state.phase === KyokuTurnPhase.Discard).toBe(
      true,
    );

    const east = requiredResponders(record, ruleset)[0]!;
    const legal = engine.legalTileActions(record, east, ruleset);
    const discard = legal.find((action) => action.kind === GameActionKind.Discard);
    expect(discard).toBeDefined();

    const partial = new Map([[east, discard!]]);
    expect(isBeatReady(record, partial, ruleset)).toBe(true);

    const complete = completeBeatResponses(record, partial, ruleset);
    expect('error' in complete).toBe(false);
    if ('error' in complete) return;

    const events = engine.resolveRound(record, complete, ruleset);
    expect('error' in events).toBe(false);
    if ('error' in events) return;
    expect(events.length).toBeGreaterThanOrEqual(1);
  });
});
