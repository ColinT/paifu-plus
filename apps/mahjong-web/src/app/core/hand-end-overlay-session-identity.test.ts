import { describe, expect, it } from 'vitest';
import { HandEndKind, OriginalSeat, type HandEnd } from '@paifu/game-protocol';
import {
  getHandEndOverlaySessionIdentity,
  isSameHandEndOverlaySessionIdentity,
} from './hand-end-overlay-session-identity.js';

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

describe('isSameHandEndOverlaySessionIdentity', () => {
  it('distinguishes tsumo winners', () => {
    const east = getHandEndOverlaySessionIdentity(tsumoHandEnd);
    const south = getHandEndOverlaySessionIdentity({
      ...tsumoHandEnd,
      winner: OriginalSeat.South,
    });
    expect(isSameHandEndOverlaySessionIdentity(east, east)).toBe(true);
    expect(isSameHandEndOverlaySessionIdentity(east, south)).toBe(false);
  });
});
