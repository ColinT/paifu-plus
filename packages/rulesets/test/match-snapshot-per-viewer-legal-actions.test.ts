import { describe, expect, it } from 'vitest';
import { GameActionKind, MatchGamePhase, MatchSnapshotHandKind } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  buildMatchSnapshotFromRecord,
  mapMatchSeatBindings,
  MatchSeatBindingKind,
  OriginalSeat,
} from '@paifu/riichi-core';
import { drawDiscardMatchEngine } from '../src/draw-discard/draw-discard-match-engine.js';
import { narrowKanTestDrawDiscardRuleset } from '../src/draw-discard/narrow-kan-test-ruleset.js';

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
    narrowKanTestDrawDiscardRuleset.id,
    1,
    MatchGamePhase.InHand,
    seatBindings,
    record,
    viewerOriginalSeat,
    narrowKanTestDrawDiscardRuleset,
  );
  expect(snapshot.hand.kind).toBe(MatchSnapshotHandKind.Shown);
  if (snapshot.hand.kind !== MatchSnapshotHandKind.Shown) {
    throw new Error('expected shown hand');
  }
  return snapshot.hand.legalActions.map((action) => action.kind);
}

describe('match snapshot legalActions', () => {
  it('includes self-kan only on the acting seat viewer snapshot', () => {
    const concealed: Partial<Record<OriginalSeat, readonly TileId[]>> = {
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
      [OriginalSeat.South]: [],
      [OriginalSeat.West]: [],
      [OriginalSeat.North]: [],
    };
    const started = drawDiscardMatchEngine.startMatch(
      {
        seed: 'legal-actions-viewer-test',
        opponentTedashiAnimationSeed: 'legal-actions-viewer-tedashi',
        startingScores: new Map(),
      },
      narrowKanTestDrawDiscardRuleset,
    );
    const record = {
      ...started.record,
      kyokuLog: [
        {
          ...started.events[0]!,
          concealed,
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
