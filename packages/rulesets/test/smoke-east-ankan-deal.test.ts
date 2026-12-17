import { describe, expect, it } from 'vitest';
import { GameActionKind } from '@paifu/game-protocol';
import { OriginalSeat } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { drawDiscardMatchEngine } from '../src/draw-discard/draw-discard-match-engine.js';
import {
  getLegalDrawDiscardActions,
  replayDrawDiscardKyoku,
} from '../src/draw-discard/draw-discard-replay.js';
import {
  SMOKE_EAST_ANKAN_MATCH_SEED,
  SMOKE_EAST_ANKAN_WALL_BREAK,
} from '../src/draw-discard/smoke-east-ankan-deal.js';

describe('smoke east ankan deal seed', () => {
  it('deals East four man1 with a fixed East wall break and offers ankan on the first turn', () => {
    const started = drawDiscardMatchEngine.startMatch(
      {
        seed: SMOKE_EAST_ANKAN_MATCH_SEED,
        opponentTedashiAnimationSeed: 'smoke-tedashi',
        startingScores: new Map(),
      },
      drawDiscardDemoRuleset,
    );
    const deal = started.events[0]!;
    expect(deal.wallBreak).toEqual(SMOKE_EAST_ANKAN_WALL_BREAK);
    expect(
      deal.concealed[OriginalSeat.East]?.filter((tileId) => tileId === TileId.Man1),
    ).toHaveLength(4);

    const record = { ...started.record, kyokuLog: [deal] };
    const state = replayDrawDiscardKyoku(record, drawDiscardDemoRuleset);
    const legal = getLegalDrawDiscardActions(state, OriginalSeat.East, drawDiscardDemoRuleset);
    const ankan = legal.find((action) => action.kind === GameActionKind.Ankan);
    expect(ankan).toBeDefined();
    if (ankan === undefined || ankan.kind !== GameActionKind.Ankan) {
      throw new Error('expected ankan on East first turn');
    }
    expect(ankan.tileIds).toEqual([TileId.Man1, TileId.Man1, TileId.Man1, TileId.Man1]);
  });
});
