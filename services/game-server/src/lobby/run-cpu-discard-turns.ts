import { KyokuTurnPhase } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import {
  originalSeatOrdinal,
  type KyokuEvent,
  type KyokuState,
  type MatchRecord,
  type OriginalSeat,
} from '@paifu/riichi-core';
import { getRandomArrayElement } from '../get-random-array-element.js';
import { LobbySlotKind } from './lobby-slot-kind.js';
import type { SlotState } from './lobby-slot-state.js';

const MAX_CPU_TURN_GUARD = 200;

export function runCpuDiscardTurns(options: {
  readonly slots: readonly SlotState[];
  readonly matchRuleset: MatchRuleset;
  readonly getRecord: () => MatchRecord;
  readonly appendEvents: (events: readonly KyokuEvent[]) => void;
}): void {
  const engine = options.matchRuleset.matchEngine;
  for (let guard = 0; guard < MAX_CPU_TURN_GUARD; guard += 1) {
    const record = options.getRecord();
    const kyoku: KyokuState = engine.project(record, options.matchRuleset);
    if (kyoku.phase !== KyokuTurnPhase.Discard) {
      return;
    }
    const turnOriginalSeat: OriginalSeat = kyoku.turnOriginalSeat;
    const chairIndex = originalSeatOrdinal(turnOriginalSeat);
    if (options.slots[chairIndex]!.kind !== LobbySlotKind.Cpu) {
      return;
    }
    const legal = engine.legalTileActions(record, turnOriginalSeat, options.matchRuleset);
    if (legal.length === 0) {
      return;
    }
    const action = getRandomArrayElement(legal);
    const applied = engine.applyPlayerAction(
      record,
      turnOriginalSeat,
      action,
      options.matchRuleset,
    );
    if (!applied.ok) {
      return;
    }
    options.appendEvents(applied.events);
  }
}
