import { describe, expect, it } from 'vitest';
import { OriginalSeatAssignmentMode, OriginalSeatRandomizationMethod } from '@paifu/game-protocol';
import {
  getIdentityOriginalSeatByLobbyChairIndex,
  getOriginalSeatForLobbyChairIndex,
  OriginalSeat,
} from '@paifu/riichi-core';
import { getOriginalSeatByLobbyChairIndexForMatchStart } from '../src/riichi/get-original-seat-by-lobby-chair-index-for-match-start.js';
import { getShuffledOriginalSeatByLobbyChairIndex } from '../src/riichi/get-shuffled-original-seat-by-lobby-chair-index.js';
import { kyokuGameRuleset } from '../src/riichi/kyoku-ruleset.js';

describe('original seat assignment', () => {
  it('shuffles all four original seats deterministically from the match seed', () => {
    const first = getShuffledOriginalSeatByLobbyChairIndex(4, 'room:1');
    const second = getShuffledOriginalSeatByLobbyChairIndex(4, 'room:1');
    const third = getShuffledOriginalSeatByLobbyChairIndex(4, 'room:2');
    expect(first).toEqual(second);
    expect(first).not.toEqual(third);
    expect(new Set(first).size).toBe(4);
  });

  it('uses automatic shuffle for ladder randomized presets', () => {
    const layout = getOriginalSeatByLobbyChairIndexForMatchStart(
      kyokuGameRuleset,
      4,
      'ladder-seed',
    );
    expect(layout).toEqual(getShuffledOriginalSeatByLobbyChairIndex(4, 'ladder-seed'));
  });

  it('resolves lobby chair to original seat via the persisted layout', () => {
    const layout = getShuffledOriginalSeatByLobbyChairIndex(4, 'bind-test');
    for (let lobbyChairIndex = 0; lobbyChairIndex < 4; lobbyChairIndex += 1) {
      const originalSeat = getOriginalSeatForLobbyChairIndex(layout, lobbyChairIndex);
      expect(layout[lobbyChairIndex]).toBe(originalSeat);
    }
  });

  it('identity layout matches compass chair order for selected mode placeholder', () => {
    expect(getIdentityOriginalSeatByLobbyChairIndex(4)).toEqual([
      OriginalSeat.East,
      OriginalSeat.South,
      OriginalSeat.West,
      OriginalSeat.North,
    ]);
    const selectedRuleset = {
      ...kyokuGameRuleset,
      originalSeatAssignmentMode: OriginalSeatAssignmentMode.Selected,
      originalSeatRandomizationMethod: OriginalSeatRandomizationMethod.None,
    };
    expect(getOriginalSeatByLobbyChairIndexForMatchStart(selectedRuleset, 4, 'ignored')).toEqual(
      getIdentityOriginalSeatByLobbyChairIndex(4),
    );
  });
});
