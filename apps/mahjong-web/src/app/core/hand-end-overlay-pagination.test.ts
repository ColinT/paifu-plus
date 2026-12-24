import { describe, expect, it } from 'vitest';
import { HandEndKind, OriginalSeat, type HandEnd } from '@paifu/game-protocol';
import { getHandEndOverlaySessionIdentity } from './hand-end-overlay-session-identity.js';
import { HandEndOverlayPaginationKind } from './hand-end-overlay-pagination-kind.js';
import {
  createHiddenHandEndOverlayPagination,
  getHandEndOverlayPaginationState,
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

  it('starts at step 0 for a new session identity', () => {
    const sessionIdentity = getHandEndOverlaySessionIdentity(tsumoHandEnd);
    expect(
      getHandEndOverlayPaginationState(sessionIdentity, createHiddenHandEndOverlayPagination()),
    ).toEqual({
      kind: HandEndOverlayPaginationKind.Paginating,
      sessionIdentity,
      stepIndex: 0,
    });
  });

  it('resets to step 0 when the session identity changes', () => {
    const firstIdentity = getHandEndOverlaySessionIdentity(tsumoHandEnd);
    const user = {
      kind: HandEndOverlayPaginationKind.Paginating as const,
      sessionIdentity: firstIdentity,
      stepIndex: 2,
    };
    const ronIdentity = getHandEndOverlaySessionIdentity({
      ...tsumoHandEnd,
      kind: HandEndKind.Ron,
      loser: OriginalSeat.South,
    } as HandEnd);
    expect(getHandEndOverlayPaginationState(ronIdentity, user)).toEqual({
      kind: HandEndOverlayPaginationKind.Paginating,
      sessionIdentity: ronIdentity,
      stepIndex: 0,
    });
  });

  it('keeps the user step while the session identity is unchanged', () => {
    const sessionIdentity = getHandEndOverlaySessionIdentity(tsumoHandEnd);
    const user = {
      kind: HandEndOverlayPaginationKind.Paginating as const,
      sessionIdentity,
      stepIndex: 1,
    };
    expect(getHandEndOverlayPaginationState(sessionIdentity, user)).toEqual(user);
  });
});

describe('getHandEndOverlayUserPaginationAfterAdvance', () => {
  it('advances from the effective step for the current session identity', () => {
    const sessionIdentity = getHandEndOverlaySessionIdentity(tsumoHandEnd);
    const user = {
      kind: HandEndOverlayPaginationKind.Paginating as const,
      sessionIdentity,
      stepIndex: 0,
    };
    expect(getHandEndOverlayUserPaginationAfterAdvance(sessionIdentity, user)).toEqual({
      kind: HandEndOverlayPaginationKind.Paginating,
      sessionIdentity,
      stepIndex: 1,
    });
  });
});
