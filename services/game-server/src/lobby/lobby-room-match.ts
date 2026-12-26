import { randomUUID } from 'node:crypto';
import {
  KyokuTurnPhase,
  MatchGamePhase,
  ORIGINAL_SEATS_COMPASS_ORDER,
  type OriginalSeat,
} from '@paifu/game-protocol';
import {
  createRiichiStartMatchParams,
  getOriginalSeatByLobbyChairIndexForMatchStart,
  type RegisteredMatchRuleset,
} from '@paifu/rulesets';
import type { KyokuEvent, MatchRecord, MatchRuleset } from '@paifu/riichi-core';
import {
  getOriginalSeatForLobbyChairIndex,
  type OriginalSeatByLobbyChairIndex,
} from '@paifu/riichi-core';
import { ActiveHandKind, type ActiveHandState } from './active-hand-state.js';
import { LobbySlotKind } from './lobby-slot-kind.js';
import type { SlotState } from './lobby-slot-state.js';
import { FinishHandOutcomeKind } from './finish-hand-outcome-kind.js';
import type { PendingAfterHandEnd } from './pending-after-hand-end.js';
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
    pendingAfterHandEnd: activeHand.pendingAfterHandEnd,
  };
}

export function startActiveHand(
  roomId: string,
  seatCount: number,
  matchRuleset: MatchRuleset,
  hostSelectedOriginalSeatByLobbyChairIndex?: OriginalSeatByLobbyChairIndex,
): ActiveHandState {
  const engine = matchRuleset.matchEngine;
  const matchSeed = `${roomId}:${Date.now()}`;
  const startingScores = new Map(
    ORIGINAL_SEATS_COMPASS_ORDER.slice(0, seatCount).map((originalSeat) => [
      originalSeat,
      matchRuleset.startingScore,
    ]),
  );
  const originalSeatByLobbyChairIndex = getOriginalSeatByLobbyChairIndexForMatchStart(
    matchRuleset,
    seatCount,
    matchSeed,
    hostSelectedOriginalSeatByLobbyChairIndex,
  );
  const started = engine.startMatch(
    createRiichiStartMatchParams(matchRuleset, {
      seed: matchSeed,
      opponentTedashiAnimationSeed: randomUUID(),
      startingScores,
      originalSeatByLobbyChairIndex,
    }),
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
      readonly kind: FinishHandOutcomeKind.AwaitingDismiss;
      readonly activeHand: ActiveHandState;
      readonly gamePhaseAfterBroadcast: MatchGamePhase.HandEnd;
    };

function getCpuDismissedOriginalSeats(
  slots: readonly SlotState[],
  originalSeatByLobbyChairIndex: OriginalSeatByLobbyChairIndex,
): OriginalSeat[] {
  const dismissed: OriginalSeat[] = [];
  for (let lobbyChairIndex = 0; lobbyChairIndex < slots.length; lobbyChairIndex += 1) {
    const slot = slots[lobbyChairIndex];
    if (slot !== undefined && slot.kind === LobbySlotKind.Cpu) {
      dismissed.push(
        getOriginalSeatForLobbyChairIndex(originalSeatByLobbyChairIndex, lobbyChairIndex),
      );
    }
  }
  return dismissed;
}

export function finishHandIfEnded(
  activeHand: ActiveHandState,
  matchRuleset: MatchRuleset,
  slots: readonly SlotState[],
): FinishHandOutcome {
  if (activeHand.kind !== ActiveHandKind.Present || activeHand.pendingAfterHandEnd !== undefined) {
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
  const nextKyokuLog = [...record.kyokuLog, ...ended.handEndEvents];
  const pendingAfterHandEnd: PendingAfterHandEnd = {
    nextKyokuEvents: ended.nextKyokuEvents,
    isMatchEnded: !ended.isMatchContinuing,
    matchEndPayments: ended.matchEndPayments,
    dismissedOriginalSeats: getCpuDismissedOriginalSeats(
      slots,
      record.match.originalSeatByLobbyChairIndex,
    ),
  };

  return {
    kind: FinishHandOutcomeKind.AwaitingDismiss,
    gamePhaseAfterBroadcast: MatchGamePhase.HandEnd,
    activeHand: {
      kind: ActiveHandKind.Present,
      record: {
        ...record,
        match: ended.match,
        kyokuLog: nextKyokuLog,
      },
      pendingAfterHandEnd,
    },
  };
}

export function dismissHandEndForSeat(
  activeHand: ActiveHandState,
  originalSeat: OriginalSeat,
): ActiveHandState {
  if (activeHand.kind !== ActiveHandKind.Present || activeHand.pendingAfterHandEnd === undefined) {
    return activeHand;
  }
  const pending = activeHand.pendingAfterHandEnd;
  if (pending.dismissedOriginalSeats.includes(originalSeat)) {
    return activeHand;
  }
  return {
    ...activeHand,
    pendingAfterHandEnd: {
      ...pending,
      dismissedOriginalSeats: [...pending.dismissedOriginalSeats, originalSeat],
    },
  };
}

export function getHumanOriginalSeatsAwaitingHandEndDismiss(
  slots: readonly SlotState[],
  originalSeatByLobbyChairIndex: OriginalSeatByLobbyChairIndex,
  dismissedOriginalSeats: readonly OriginalSeat[],
): OriginalSeat[] {
  const awaiting: OriginalSeat[] = [];
  for (let lobbyChairIndex = 0; lobbyChairIndex < slots.length; lobbyChairIndex += 1) {
    const slot = slots[lobbyChairIndex];
    if (slot === undefined || slot.kind !== LobbySlotKind.Human) {
      continue;
    }
    const originalSeat = getOriginalSeatForLobbyChairIndex(
      originalSeatByLobbyChairIndex,
      lobbyChairIndex,
    );
    if (!dismissedOriginalSeats.includes(originalSeat)) {
      awaiting.push(originalSeat);
    }
  }
  return awaiting;
}

export function isHandEndDismissComplete(
  slots: readonly SlotState[],
  originalSeatByLobbyChairIndex: OriginalSeatByLobbyChairIndex,
  dismissedOriginalSeats: readonly OriginalSeat[],
): boolean {
  return (
    getHumanOriginalSeatsAwaitingHandEndDismiss(
      slots,
      originalSeatByLobbyChairIndex,
      dismissedOriginalSeats,
    ).length === 0
  );
}

export function completeHandEndAfterDismiss(activeHand: ActiveHandState): {
  readonly activeHand: ActiveHandState;
  readonly isMatchEnded: boolean;
} {
  if (activeHand.kind !== ActiveHandKind.Present || activeHand.pendingAfterHandEnd === undefined) {
    throw new Error('completeHandEndAfterDismiss without pending hand end');
  }
  const pending = activeHand.pendingAfterHandEnd;
  const record: MatchRecord = {
    ...activeHand.record,
    kyokuLog: [...activeHand.record.kyokuLog, ...pending.nextKyokuEvents],
  };
  if (pending.isMatchEnded) {
    return {
      isMatchEnded: true,
      activeHand: { kind: ActiveHandKind.Absent },
    };
  }
  return {
    isMatchEnded: false,
    activeHand: {
      kind: ActiveHandKind.Present,
      record,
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
  readonly ruleset: RegisteredMatchRuleset;
  readonly slots: readonly SlotState[];
  getActiveHand: () => ActiveHandState;
  setActiveHand: (activeHand: ActiveHandState) => void;
  readonly gamePhase: MatchGamePhase;
  readonly onCpuActionApplied: () => Promise<void> | void;
}): Promise<void> {
  if (options.gamePhase !== MatchGamePhase.Playing) {
    return;
  }
  const matchRuleset = options.ruleset;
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

export function getHandEndReviewFromActiveHand(activeHand: ActiveHandState) {
  if (activeHand.kind !== ActiveHandKind.Present || activeHand.pendingAfterHandEnd === undefined) {
    return undefined;
  }
  const pending = activeHand.pendingAfterHandEnd;
  return {
    isMatchEnded: pending.isMatchEnded,
    matchEndPayments: pending.matchEndPayments,
    dismissedOriginalSeats: pending.dismissedOriginalSeats,
  };
}
