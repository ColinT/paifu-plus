import { describe, expect, it } from 'vitest';
import {
  DiscardSource,
  GameActionKind,
  RiichiInPlayDiscardMode,
  type GameAction,
} from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { getAutoRiichiTsumogiriDiscardGameAction } from '../src/draw-discard/get-auto-riichi-tsumogiri-discard-game-action.js';

describe('getAutoRiichiTsumogiriDiscardGameAction', () => {
  const soleDiscard: GameAction = {
    kind: GameActionKind.Discard,
    tileId: TileId.Pin1,
    source: DiscardSource.Tsumogiri,
  };

  it('returns the sole discard when mode is automatic and self is in riichi', () => {
    expect(
      getAutoRiichiTsumogiriDiscardGameAction(
        [soleDiscard],
        RiichiInPlayDiscardMode.AutomaticTsumogiri,
        true,
      ),
    ).toBe(soleDiscard);
  });

  it('returns null when mode is manual', () => {
    expect(
      getAutoRiichiTsumogiriDiscardGameAction([soleDiscard], RiichiInPlayDiscardMode.Manual, true),
    ).toBeNull();
  });

  it('returns null when tsumo is also legal', () => {
    expect(
      getAutoRiichiTsumogiriDiscardGameAction(
        [soleDiscard, { kind: GameActionKind.Tsumo }],
        RiichiInPlayDiscardMode.AutomaticTsumogiri,
        true,
      ),
    ).toBeNull();
  });
});
