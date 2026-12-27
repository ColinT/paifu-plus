import type WebSocket from 'ws';
import {
  encodeJson,
  getSeatWindForOriginalSeat,
  getWindDisplayLabel,
  MatchGamePhase,
  OriginalSeat,
  ServerMessageType,
} from '@paifu/game-protocol';
import type { RegisteredMatchRuleset } from '@paifu/rulesets';
import {
  buildMatchSnapshotFromRecord,
  getLobbyChairIndexForOriginalSeat,
  getOriginalSeatForLobbyChairIndex,
  mapMatchSeatBindings,
  type OriginalSeatByLobbyChairIndex,
} from '@paifu/riichi-core';
import type { MatchSeatBindings } from '@paifu/riichi-core';
import { LobbySlotKind } from './lobby-slot-kind.js';
import type { SlotState } from './lobby-slot-state.js';
import { SeatBindingKind } from './seat-binding-state.js';
import { ActiveHandKind, type ActiveHandState } from './active-hand-state.js';
import { getHandEndReviewFromActiveHand } from './lobby-room-match.js';

export type LobbyHumanProfile = {
  readonly playerId: string;
  readonly displayName: string;
};

export type MatchSnapshotRecipient = {
  readonly lobbyChairIndex: number;
  readonly socket: WebSocket;
};

function getCpuDisplayLabelForOriginalSeat(originalSeat: OriginalSeat): string {
  const seatWind = getSeatWindForOriginalSeat(originalSeat, OriginalSeat.East);
  return `CPU ${getWindDisplayLabel(seatWind)}`;
}

export function getLobbySeatBindings(
  slots: readonly SlotState[],
  originalSeatByLobbyChairIndex: OriginalSeatByLobbyChairIndex,
  getHumanProfile: (connectionId: string) => LobbyHumanProfile | undefined,
): MatchSeatBindings {
  return mapMatchSeatBindings((originalSeat) => {
    const lobbyChairIndex = getLobbyChairIndexForOriginalSeat(
      originalSeatByLobbyChairIndex,
      originalSeat,
    );
    const slot = slots[lobbyChairIndex];
    if (slot === undefined || slot.kind === LobbySlotKind.Empty) {
      return { kind: SeatBindingKind.Vacant };
    }
    if (slot.kind === LobbySlotKind.Cpu) {
      return {
        kind: SeatBindingKind.Bound,
        playerId: `cpu-${lobbyChairIndex}`,
        displayName: getCpuDisplayLabelForOriginalSeat(originalSeat),
      };
    }
    const profile = getHumanProfile(slot.connectionId);
    if (!profile) {
      return { kind: SeatBindingKind.Vacant };
    }
    return {
      kind: SeatBindingKind.Bound,
      playerId: profile.playerId,
      displayName: profile.displayName,
    };
  });
}

/** One {@link buildMatchSnapshotFromRecord} per recipient — legal actions stay per viewer seat. */
export function broadcastMatchSnapshots(options: {
  readonly roomId: string;
  readonly ruleset: RegisteredMatchRuleset;
  readonly matchRevision: number;
  readonly gamePhase: MatchGamePhase;
  readonly activeHand: ActiveHandState;
  readonly slots: readonly SlotState[];
  readonly getHumanProfile: (connectionId: string) => LobbyHumanProfile | undefined;
  readonly recipients: Iterable<MatchSnapshotRecipient>;
}): void {
  if (options.activeHand.kind !== ActiveHandKind.Present) {
    return;
  }
  const record = options.activeHand.record;
  const handEndReview = getHandEndReviewFromActiveHand(options.activeHand);
  const originalSeatByLobbyChairIndex = record.match.originalSeatByLobbyChairIndex;
  const seatBindings = getLobbySeatBindings(
    options.slots,
    originalSeatByLobbyChairIndex,
    options.getHumanProfile,
  );
  const matchRuleset = options.ruleset;
  for (const recipient of options.recipients) {
    const viewerOriginalSeat = getOriginalSeatForLobbyChairIndex(
      originalSeatByLobbyChairIndex,
      recipient.lobbyChairIndex,
    );
    const snapshot = buildMatchSnapshotFromRecord(
      options.ruleset.id,
      options.matchRevision,
      options.gamePhase,
      seatBindings,
      record,
      viewerOriginalSeat,
      matchRuleset,
      handEndReview,
    );
    const message = encodeJson({
      type: ServerMessageType.MatchSnapshot,
      roomId: options.roomId,
      snapshot,
    });
    if (recipient.socket.readyState === recipient.socket.OPEN) {
      recipient.socket.send(message);
    }
  }
}
