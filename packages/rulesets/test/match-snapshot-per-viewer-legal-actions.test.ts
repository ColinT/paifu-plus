import { describe, expect, it } from 'vitest';
import { GameActionKind, MatchGamePhase, MatchSnapshotHandKind } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  buildMatchSnapshotFromRecord,
  mapMatchSeatBindings,
  MatchSeatBindingKind,
  OriginalSeat,
} from '@paifu/riichi-core';
import { riichiMatchEngine } from '../src/riichi/match-engine.js';
import { createRiichiStartMatchParams } from '../src/riichi/create-riichi-start-match-params.js';
import { kyokuGameRuleset } from '../src/riichi/kyoku-ruleset.js';

function getLegalActionKindsForViewer(
  viewerOriginalSeat: OriginalSeat,
  record: Parameters<typeof buildMatchSnapshotFromRecord>[4],
): readonly GameActionKind[] {
  const seatBindings = mapMatchSeatBindings(() => ({
    kind: MatchSeatBindingKind.Bound,
    playerId: 'player',
    displayName: 'Player',
  }));
  const snapshot = buildMatchSnapshotFromRecord(
    kyokuGameRuleset.id,
    1,
    MatchGamePhase.Playing,
    seatBindings,
    record,
    viewerOriginalSeat,
    kyokuGameRuleset,
  );
  expect(snapshot.hand.kind).toBe(MatchSnapshotHandKind.Shown);
  if (snapshot.hand.kind !== MatchSnapshotHandKind.Shown) {
    throw new Error('expected shown hand');
  }
  return snapshot.hand.legalActions.map((action) => action.kind);
}

describe('match snapshot legalActions', () => {
  it('includes self-kan only on the acting seat viewer snapshot', () => {
    const started = riichiMatchEngine.startMatch(
      createRiichiStartMatchParams(kyokuGameRuleset, {
        seed: 'legal-actions-viewer-test',
        opponentTedashiAnimationSeed: 'legal-actions-viewer-tedashi',
      }),
      kyokuGameRuleset,
    );
    const dealEvent = started.events[0]!;
    const record = {
      ...started.record,
      kyokuLog: [
        {
          ...dealEvent,
          concealed: {
            ...dealEvent.concealed,
            [OriginalSeat.East]: [
              TileId.Man1,
              TileId.Man1,
              TileId.Man1,
              TileId.Man1,
              TileId.Man2,
              TileId.Man3,
              TileId.Man4,
              TileId.Man5,
              TileId.Man6,
              TileId.Man7,
              TileId.Man8,
              TileId.Man9,
              TileId.HonorEast,
            ],
          },
        },
        ...started.events.slice(1),
      ],
    };

    const eastKinds = getLegalActionKindsForViewer(OriginalSeat.East, record);
    const southKinds = getLegalActionKindsForViewer(OriginalSeat.South, record);

    expect(eastKinds).toContain(GameActionKind.Ankan);
    expect(southKinds).not.toContain(GameActionKind.Ankan);
    expect(southKinds).not.toContain(GameActionKind.Kakan);
    expect(southKinds).not.toContain(GameActionKind.Discard);
  });
});
