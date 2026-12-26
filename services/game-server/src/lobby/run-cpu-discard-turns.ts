import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import {
  getLobbyChairIndexForOriginalSeat,
  getOriginalSeatForLobbyChairIndex,
  type KyokuEvent,
  type KyokuState,
  type MatchRecord,
  type OriginalSeat,
  type TileGameAction,
} from '@paifu/riichi-core';
import { getRandomArrayElement } from '@paifu/array';
import { delayMilliseconds } from './delay-milliseconds.js';
import { LobbySlotKind } from './lobby-slot-kind.js';
import type { SlotState } from './lobby-slot-state.js';

const MAX_CPU_TURN_GUARD = 400;

function pickCpuCallAction(legal: readonly TileGameAction[]): TileGameAction {
  const ponAction = legal.find((action) => action.kind === GameActionKind.Pon);
  if (ponAction !== undefined) {
    return ponAction;
  }
  const chiAction = legal.find((action) => action.kind === GameActionKind.Chi);
  if (chiAction !== undefined) {
    return chiAction;
  }
  const passAction = legal.find((action) => action.kind === GameActionKind.Pass);
  if (passAction !== undefined) {
    return passAction;
  }
  return legal[0]!;
}

export async function runCpuDiscardTurns(options: {
  readonly slots: readonly SlotState[];
  readonly matchRuleset: MatchRuleset;
  readonly getRecord: () => MatchRecord;
  readonly appendEvents: (events: readonly KyokuEvent[]) => void;
  /** Invoked after each CPU-attributed action is applied, before the pacing delay. */
  readonly onCpuActionApplied: () => Promise<void> | void;
}): Promise<void> {
  const engine = options.matchRuleset.matchEngine;
  const cpuMoveDelayMilliseconds = options.matchRuleset.cpuMoveDelayMilliseconds;
  for (let guard = 0; guard < MAX_CPU_TURN_GUARD; guard += 1) {
    let record = options.getRecord();

    const implicitEvents = engine.nextImplicitAction(record, options.matchRuleset);
    if (implicitEvents !== null) {
      options.appendEvents(implicitEvents);
      continue;
    }

    record = options.getRecord();
    const kyoku: KyokuState = engine.project(record, options.matchRuleset);
    if (kyoku.phase === KyokuTurnPhase.Ended) {
      return;
    }

    const originalSeatByLobbyChairIndex = record.match.originalSeatByLobbyChairIndex;

    if (kyoku.phase === KyokuTurnPhase.ClaimWindow) {
      let progressed = false;
      for (let lobbyChairIndex = 0; lobbyChairIndex < options.slots.length; lobbyChairIndex += 1) {
        if (options.slots[lobbyChairIndex]!.kind !== LobbySlotKind.Cpu) {
          continue;
        }
        const originalSeat = getOriginalSeatForLobbyChairIndex(
          originalSeatByLobbyChairIndex,
          lobbyChairIndex,
        );
        const legal = engine.legalTileActions(record, originalSeat, options.matchRuleset);
        if (legal.length === 0) {
          continue;
        }
        // A CPU with any legal claim-window action must answer (pon/chi, else pass). Skipping seats
        // whose only options are e.g. daiminkan + pass would leave the window open forever.
        const action = pickCpuCallAction(legal);
        const applied = engine.applyPlayerAction(
          record,
          originalSeat,
          action,
          options.matchRuleset,
        );
        if (!applied.ok) {
          continue;
        }
        options.appendEvents(applied.events);
        progressed = true;
        await options.onCpuActionApplied();
        await delayMilliseconds(cpuMoveDelayMilliseconds);
      }
      if (progressed) {
        continue;
      }
      return;
    }

    if (kyoku.phase !== KyokuTurnPhase.Discard) {
      return;
    }
    const turnOriginalSeat: OriginalSeat = kyoku.turnOriginalSeat;
    const lobbyChairIndex = getLobbyChairIndexForOriginalSeat(
      originalSeatByLobbyChairIndex,
      turnOriginalSeat,
    );
    if (options.slots[lobbyChairIndex]!.kind !== LobbySlotKind.Cpu) {
      return;
    }
    const legal = engine.legalTileActions(record, turnOriginalSeat, options.matchRuleset);
    if (legal.length === 0) {
      return;
    }
    // Surface the draw itself as a visible step before deciding what to discard, so clients can
    // animate the drawn tile arriving before the (separately paced) discard.
    await options.onCpuActionApplied();
    await delayMilliseconds(cpuMoveDelayMilliseconds);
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
    await options.onCpuActionApplied();
    await delayMilliseconds(cpuMoveDelayMilliseconds);
  }
}
