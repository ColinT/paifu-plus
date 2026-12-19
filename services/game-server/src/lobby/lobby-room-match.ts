import { randomUUID } from 'node:crypto';
import { KyokuTurnPhase, MatchGamePhase } from '@paifu/game-protocol';
import { type GameRulesetRegistration } from '@paifu/rulesets';
import type { KyokuEvent, MatchRecord, MatchRuleset, OriginalSeat } from '@paifu/riichi-core';
import { originalSeatFromCompassIndex } from '@paifu/riichi-core';
import { ActiveHandKind, type ActiveHandState } from './active-hand-state.js';
import { LobbySlotKind } from './lobby-slot-kind.js';
import type { SlotState } from './lobby-slot-state.js';
import { FinishHandOutcomeKind } from './finish-hand-outcome-kind.js';
import { runCpuDiscardTurns } from './run-cpu-discard-turns.js';

export function getActiveHandWithKyokuLogEvents(
  activeHand: ActiveHandState,
  events: readonly KyokuEvent[],
): ActiveHandState {
  if (activeHand.kind !== ActiveHandKind.Present || events.length === 0) {
    return activeHand;
  }
  const record = activeHand.record;
  return {
    kind: ActiveHandKind.Present,
    record: {
      ...record,
      kyokuLog: [...record.kyokuLog, ...events],
    },
  };
}

export function startActiveHand(
  roomId: string,
  seatCount: number,
  matchRuleset: MatchRuleset,
): ActiveHandState {
  const engine = matchRuleset.matchEngine;
  const startingScores = new Map<OriginalSeat, number>();
  for (let seat = 0; seat < seatCount; seat += 1) {
    startingScores.set(originalSeatFromCompassIndex(seat), matchRuleset.startingScore);
  }
  const started = engine.startMatch(
    {
      seed: `${roomId}:${Date.now()}`,
      opponentTedashiAnimationSeed: randomUUID(),
      startingScores,
    },
    matchRuleset,
  );
  return {
    kind: ActiveHandKind.Present,
    record: {
      ...started.record,
      kyokuLog: [...started.events],
    },
  };
}

export type FinishHandOutcome =
  | { readonly kind: FinishHandOutcomeKind.Unchanged }
  | {
      readonly kind: FinishHandOutcomeKind.MatchEnded;
      readonly activeHand: ActiveHandState;
      readonly gamePhaseAfterBroadcast: MatchGamePhase.HandEnd;
    }
  | {
      readonly kind: FinishHandOutcomeKind.MatchContinuing;
      readonly activeHand: ActiveHandState;
      readonly gamePhaseAfterBroadcast: MatchGamePhase.Playing;
    };

export function finishHandIfEnded(
  activeHand: ActiveHandState,
  matchRuleset: MatchRuleset,
): FinishHandOutcome {
  if (activeHand.kind !== ActiveHandKind.Present) {
    return { kind: FinishHandOutcomeKind.Unchanged };
  }
  const engine = matchRuleset.matchEngine;
  const record = activeHand.record;
  const kyoku = engine.project(record, matchRuleset);
  if (kyoku.phase !== KyokuTurnPhase.Ended) {
    return { kind: FinishHandOutcomeKind.Unchanged };
  }

  const ended = engine.endKyoku(record, matchRuleset);
  if ('error' in ended) {
    throw new Error(ended.error);
  }
  const nextKyokuLog = [...record.kyokuLog, ...ended.handEndEvents, ...ended.nextKyokuEvents];
  if (ended.isMatchContinuing) {
    return {
      kind: FinishHandOutcomeKind.MatchContinuing,
      gamePhaseAfterBroadcast: MatchGamePhase.Playing,
      activeHand: {
        kind: ActiveHandKind.Present,
        record: {
          ...record,
          match: ended.match,
          kyokuLog: nextKyokuLog,
        },
      },
    };
  }

  return {
    kind: FinishHandOutcomeKind.MatchEnded,
    gamePhaseAfterBroadcast: MatchGamePhase.HandEnd,
    activeHand: {
      kind: ActiveHandKind.Present,
      record: {
        ...record,
        match: ended.match,
        kyokuLog: nextKyokuLog,
      },
    },
  };
}

export function resetHumanReadyAfterHand(slots: SlotState[]): void {
  for (let index = 0; index < slots.length; index += 1) {
    const slot = slots[index]!;
    if (slot.kind === LobbySlotKind.Human) {
      slots[index] = { ...slot, isReady: false };
    }
  }
}

export async function runMatchAutomation(options: {
  readonly ruleset: GameRulesetRegistration;
  readonly slots: readonly SlotState[];
  getActiveHand: () => ActiveHandState;
  setActiveHand: (activeHand: ActiveHandState) => void;
  readonly gamePhase: MatchGamePhase;
  readonly onCpuActionApplied: () => Promise<void> | void;
}): Promise<void> {
  if (options.gamePhase !== MatchGamePhase.Playing) {
    return;
  }
  const matchRuleset = options.ruleset.matchRuleset;
  await runCpuDiscardTurns({
    slots: options.slots,
    matchRuleset,
    getRecord: () => {
      const activeHand = options.getActiveHand();
      if (activeHand.kind !== ActiveHandKind.Present) {
        throw new Error('CPU turns require an active hand');
      }
      return activeHand.record;
    },
    appendEvents: (events) => {
      options.setActiveHand(getActiveHandWithKyokuLogEvents(options.getActiveHand(), events));
    },
    onCpuActionApplied: options.onCpuActionApplied,
  });
}
