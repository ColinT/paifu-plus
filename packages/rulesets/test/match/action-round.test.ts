import { describe, expect, it } from 'vitest';
import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import { OriginalSeat } from '@paifu/riichi-core';
import {
  actionRoundParticipation,
  legalTileActionsBySeat,
} from '../../src/ladder/match/ladder-action-round.js';
import { ladderRuleset } from '../../src/rulesets/ladder.js';

const engine = ladderRuleset.matchEngine!;
const ruleset = ladderRuleset;

describe('ruleset-owned action discovery', () => {
  it('legalTileActionsBySeat only lists required actors at deal start', () => {
    const started = engine.startMatch(
      {
        seed: 'by-seat-open',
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
    const bySeat = legalTileActionsBySeat(record, ruleset);
    expect(bySeat.size).toBe(1);
    expect(bySeat.has(OriginalSeat.East)).toBe(true);
    expect(actionRoundParticipation(record, OriginalSeat.South, ruleset)).toBe('omit');
  });

  it('applyPlayerAction appends one log event and replay advances', () => {
    const started = engine.startMatch(
      {
        seed: 'per-action',
        startingScores: new Map([
          [OriginalSeat.East, 25000],
          [OriginalSeat.South, 25000],
          [OriginalSeat.West, 25000],
          [OriginalSeat.North, 25000],
        ]),
      },
      ruleset,
    );
    let record = { ...started.record, kyokuLog: [...started.events] };
    const east = OriginalSeat.East;
    const discard = engine
      .legalTileActions(record, east, ruleset)
      .find((action) => action.kind === GameActionKind.Discard);
    expect(discard).toBeDefined();

    const applied = engine.applyPlayerAction(record, east, discard!, ruleset);
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;

    record = { ...record, kyokuLog: [...record.kyokuLog, ...applied.events] };
    const after = engine.project(record, ruleset);
    expect(
      after.phase === KyokuTurnPhase.ClaimWindow ||
        after.phase === KyokuTurnPhase.Draw ||
        after.phase === KyokuTurnPhase.Discard,
    ).toBe(true);
  });
});
