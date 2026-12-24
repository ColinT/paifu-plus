import { describe, expect, it } from 'vitest';
import { HandEndKind, OriginalSeat, type HandEnd } from '@paifu/game-protocol';
import { HandEndOverlayPaginationKind } from './hand-end-overlay-pagination-kind.js';
import {
  createHiddenHandEndOverlayPagination,
  getHandEndOverlayPaginationState,
  getHandEndOverlayResetKey,
  getHandEndOverlayUserPaginationAfterAdvance,
} from './hand-end-overlay-pagination.js';

const tsumoHandEnd: HandEnd = {
  kind: HandEndKind.Tsumo,
  winner: OriginalSeat.East,
  winningTileId: 'man.1' as never,
  han: 1,
  fu: 30,
  scoreText: '1000',
  yaku: [],
  winReveals: [],
  scoreDeltas: [0, 0, 0, 0],
  payments: [],
};

describe('getHandEndOverlayPaginationState', () => {
  it('is hidden when the session has no active hand-end identity', () => {
    expect(
      getHandEndOverlayPaginationState(undefined, createHiddenHandEndOverlayPagination()),
    ).toEqual({
      kind: HandEndOverlayPaginationKind.Hidden,
    });
  });

  it('starts at step 0 for a new session key', () => {
    const resetKey = getHandEndOverlayResetKey(tsumoHandEnd);
    expect(
      getHandEndOverlayPaginationState(resetKey, createHiddenHandEndOverlayPagination()),
    ).toEqual({
      kind: HandEndOverlayPaginationKind.Paginating,
      resetKey,
      stepIndex: 0,
    });
  });

  it('resets to step 0 when the session key changes', () => {
    const firstKey = getHandEndOverlayResetKey(tsumoHandEnd);
    const user = {
      kind: HandEndOverlayPaginationKind.Paginating as const,
      resetKey: firstKey,
      stepIndex: 2,
    };
    const ronKey = getHandEndOverlayResetKey({
      ...tsumoHandEnd,
      kind: HandEndKind.Ron,
      loser: OriginalSeat.South,
    } as HandEnd);
    expect(getHandEndOverlayPaginationState(ronKey, user)).toEqual({
      kind: HandEndOverlayPaginationKind.Paginating,
      resetKey: ronKey,
      stepIndex: 0,
    });
  });

  it('keeps the user step while the session key is unchanged', () => {
    const resetKey = getHandEndOverlayResetKey(tsumoHandEnd);
    const user = {
      kind: HandEndOverlayPaginationKind.Paginating as const,
      resetKey,
      stepIndex: 1,
    };
    expect(getHandEndOverlayPaginationState(resetKey, user)).toEqual(user);
  });
});

describe('getHandEndOverlayUserPaginationAfterAdvance', () => {
  it('advances from the effective step for the current session key', () => {
    const resetKey = getHandEndOverlayResetKey(tsumoHandEnd);
    const user = {
      kind: HandEndOverlayPaginationKind.Paginating as const,
      resetKey,
      stepIndex: 0,
    };
    expect(getHandEndOverlayUserPaginationAfterAdvance(resetKey, user)).toEqual({
      kind: HandEndOverlayPaginationKind.Paginating,
      resetKey,
      stepIndex: 1,
    });
  });
});
