import { describe, expect, it } from 'vitest';
import { DiscardSource, GameActionKind, HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import { kyokuGameRuleset } from '../src/riichi/kyoku-ruleset.js';
import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat, sortHand } from '@paifu/riichi-core';
import { riichiMatchEngine } from '../src/riichi/match-engine.js';
import { createRiichiStartMatchParams } from '../src/riichi/create-riichi-start-match-params.js';

describe('riichi match engine', () => {
  it('starts with dealer discard phase and ends when wall is empty', () => {
    const engine = riichiMatchEngine;
    const startingScores = new Map([
      [OriginalSeat.East, 25_000],
      [OriginalSeat.South, 25_000],
      [OriginalSeat.West, 25_000],
      [OriginalSeat.North, 25_000],
    ]);
    const started = engine.startMatch(
      createRiichiStartMatchParams(kyokuGameRuleset, {
        seed: 'test-seed',
        opponentTedashiAnimationSeed: 'test-tedashi-animation',
        startingScores,
      }),
      kyokuGameRuleset,
    );
    let record = { ...started.record, kyokuLog: [...started.events] };
    let state = engine.project(record, kyokuGameRuleset);
    expect(state.phase).toBe(KyokuTurnPhase.Discard);
    if (state.phase !== KyokuTurnPhase.Discard) {
      throw new Error('expected discard phase at hand start');
    }
    expect(state.turnOriginalSeat).toBe(OriginalSeat.East);

    const dealer = state.players[OriginalSeat.East];
    expect(dealer.concealedTileIds).toHaveLength(14);
    expect(dealer.lastDrawnTile).toBe(dealer.concealedTileIds[13]);
    const dealerBody = dealer.concealedTileIds.slice(0, 13);
    expect(dealerBody).toEqual(sortHand(state.tileCatalog, dealerBody));

    let guard = 0;
    while (state.phase !== KyokuTurnPhase.Ended && guard < 400) {
      guard += 1;
      const implicit = engine.nextImplicitAction(record, kyokuGameRuleset);
      if (implicit !== null) {
        record = { ...record, kyokuLog: [...record.kyokuLog, ...implicit] };
        state = engine.project(record, kyokuGameRuleset);
        continue;
      }
      if (state.phase === KyokuTurnPhase.ClaimWindow) {
        for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
          const legal = engine.legalTileActions(record, originalSeat, kyokuGameRuleset);
          const passAction = legal.find((action) => action.kind === GameActionKind.Pass);
          if (passAction === undefined) {
            continue;
          }
          const applied = engine.applyPlayerAction(
            record,
            originalSeat,
            passAction,
            kyokuGameRuleset,
          );
          expect(applied.ok).toBe(true);
          if (!applied.ok) {
            break;
          }
          record = { ...record, kyokuLog: [...record.kyokuLog, ...applied.events] };
        }
        state = engine.project(record, kyokuGameRuleset);
        continue;
      }
      if (state.phase !== KyokuTurnPhase.Discard) {
        continue;
      }
      const originalSeat = state.turnOriginalSeat;
      const legal = engine.legalTileActions(record, originalSeat, kyokuGameRuleset);
      expect(legal.length).toBeGreaterThan(0);
      const action = legal[0];
      if (action === undefined) {
        throw new Error('expected at least one legal action');
      }
      const applied = engine.applyPlayerAction(record, originalSeat, action, kyokuGameRuleset);
      expect(applied.ok).toBe(true);
      if (!applied.ok) break;
      record = { ...record, kyokuLog: [...record.kyokuLog, ...applied.events] };
      state = engine.project(record, kyokuGameRuleset);
    }
    expect(state.phase).toBe(KyokuTurnPhase.Ended);
    if (state.phase !== KyokuTurnPhase.Ended) {
      throw new Error('expected ended phase after replay');
    }
    expect(state.handEnd.kind).toBe(HandEndKind.Ryuukyoku);
  });

  it('keeps concealed hands fully sorted after a tedashi discard, even once a call option is available', () => {
    const engine = riichiMatchEngine;
    const startingScores = new Map([
      [OriginalSeat.East, 25_000],
      [OriginalSeat.South, 25_000],
      [OriginalSeat.West, 25_000],
      [OriginalSeat.North, 25_000],
    ]);
    const started = engine.startMatch(
      createRiichiStartMatchParams(kyokuGameRuleset, {
        seed: 'tedashi-sort-seed',
        opponentTedashiAnimationSeed: 'tedashi-sort-animation',
        startingScores,
      }),
      kyokuGameRuleset,
    );
    let record = { ...started.record, kyokuLog: [...started.events] };
    let state = engine.project(record, kyokuGameRuleset);

    let guard = 0;
    while (state.phase !== KyokuTurnPhase.Ended && guard < 400) {
      guard += 1;
      const implicit = engine.nextImplicitAction(record, kyokuGameRuleset);
      if (implicit !== null) {
        record = { ...record, kyokuLog: [...record.kyokuLog, ...implicit] };
        state = engine.project(record, kyokuGameRuleset);
        continue;
      }
      if (state.phase === KyokuTurnPhase.ClaimWindow) {
        for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
          const legal = engine.legalTileActions(record, originalSeat, kyokuGameRuleset);
          const passAction = legal.find((action) => action.kind === GameActionKind.Pass);
          if (passAction === undefined) {
            continue;
          }
          const applied = engine.applyPlayerAction(
            record,
            originalSeat,
            passAction,
            kyokuGameRuleset,
          );
          expect(applied.ok).toBe(true);
          if (!applied.ok) {
            break;
          }
          record = { ...record, kyokuLog: [...record.kyokuLog, ...applied.events] };
        }
        state = engine.project(record, kyokuGameRuleset);
        continue;
      }
      if (state.phase !== KyokuTurnPhase.Discard) {
        continue;
      }
      const originalSeat = state.turnOriginalSeat;
      const legal = engine.legalTileActions(record, originalSeat, kyokuGameRuleset);
      expect(legal.length).toBeGreaterThan(0);
      // Prefer a tedashi discard (discarding a tile other than the one just drawn)
      // so a duplicate, separated draw tile is left stranded at the tail of
      // `concealed` if it is not re-sorted after the discard.
      const fallbackAction = legal[0];
      if (fallbackAction === undefined) {
        throw new Error('expected at least one legal action');
      }
      const tedashiAction =
        legal.find(
          (action) =>
            action.kind === GameActionKind.Discard && action.source !== DiscardSource.Tsumogiri,
        ) ?? fallbackAction;
      const applied = engine.applyPlayerAction(
        record,
        originalSeat,
        tedashiAction,
        kyokuGameRuleset,
      );
      expect(applied.ok).toBe(true);
      if (!applied.ok) break;
      record = { ...record, kyokuLog: [...record.kyokuLog, ...applied.events] };
      state = engine.project(record, kyokuGameRuleset);

      const discarder = state.players[originalSeat];
      expect(discarder.concealedTileIds).toEqual(
        sortHand(state.tileCatalog, discarder.concealedTileIds),
      );
    }
    expect(state.phase).toBe(KyokuTurnPhase.Ended);
  });
});
