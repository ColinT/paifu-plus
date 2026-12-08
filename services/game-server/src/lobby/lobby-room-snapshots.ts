import type WebSocket from 'ws';
import {
  encodeJson,
  getWindDisplayLabelForCompassSeatIndex,
  MatchGamePhase,
  ServerMessageType,
} from '@paifu/game-protocol';
import type { GameRulesetRegistration } from '@paifu/rulesets';
import { buildMatchSnapshotFromRecord, originalSeatFromCompassIndex } from '@paifu/riichi-core';
import type { MatchRecord } from '@paifu/riichi-core';
import { LobbySlotKind } from './lobby-slot-kind.js';
import type { SlotState } from './lobby-slot-state.js';
import {
  SeatBindingKind,
  type SeatBindingState,
  toSnapshotSeatBindings,
} from './seat-binding-state.js';

export type LobbyHumanProfile = {
  readonly playerId: string;
  readonly displayName: string;
};

export type MatchSnapshotRecipient = {
  readonly seat: number;
  readonly socket: WebSocket;
};

export function getLobbySeatBindings(
  slots: readonly SlotState[],
  getHumanProfile: (connectionId: string) => LobbyHumanProfile | undefined,
): SeatBindingState[] {
  return slots.map((slot, chairIndex) => {
    const originalSeat = originalSeatFromCompassIndex(chairIndex);
    if (slot.kind === LobbySlotKind.Cpu) {
      return {
        kind: SeatBindingKind.Bound,
        originalSeat,
        playerId: `cpu-${chairIndex}`,
        displayName: `CPU ${getWindDisplayLabelForCompassSeatIndex(chairIndex)}`,
      };
    }
    if (slot.kind === LobbySlotKind.Human) {
      const profile = getHumanProfile(slot.connectionId);
      if (!profile) {
        return { kind: SeatBindingKind.Vacant };
      }
      return {
        kind: SeatBindingKind.Bound,
        originalSeat,
        playerId: profile.playerId,
        displayName: profile.displayName,
      };
    }
    return { kind: SeatBindingKind.Vacant };
  });
}

export function broadcastMatchSnapshots(options: {
  readonly roomId: string;
  readonly ruleset: GameRulesetRegistration;
  readonly matchRevision: number;
  readonly gamePhase: MatchGamePhase;
  readonly record: MatchRecord;
  readonly slots: readonly SlotState[];
  readonly getHumanProfile: (connectionId: string) => LobbyHumanProfile | undefined;
  readonly recipients: Iterable<MatchSnapshotRecipient>;
}): void {
  const seatBindings = toSnapshotSeatBindings(
    getLobbySeatBindings(options.slots, options.getHumanProfile),
  );
  const matchRuleset = options.ruleset.matchRuleset;
  for (const recipient of options.recipients) {
    const snapshot = buildMatchSnapshotFromRecord(
      options.ruleset.id,
      options.matchRevision,
      options.gamePhase,
      seatBindings,
      options.record,
      originalSeatFromCompassIndex(recipient.seat),
      matchRuleset,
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
