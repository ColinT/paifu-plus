import type WebSocket from 'ws';
import {
  encodeJson,
  getWindDisplayLabelForCompassSeatIndex,
  MatchGamePhase,
  ServerMessageType,
} from '@paifu/game-protocol';
import type { GameRulesetRegistration } from '@paifu/rulesets';
import {
  buildMatchSnapshotFromRecord,
  mapMatchSeatBindings,
  originalSeatFromCompassIndex,
} from '@paifu/riichi-core';
import type { MatchRecord, MatchSeatBindings } from '@paifu/riichi-core';
import { LobbySlotKind } from './lobby-slot-kind.js';
import type { SlotState } from './lobby-slot-state.js';
import { SeatBindingKind } from './seat-binding-state.js';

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
): MatchSeatBindings {
  return mapMatchSeatBindings((_originalSeat, chairIndex) => {
    const slot = slots[chairIndex];
    if (slot === undefined || slot.kind === LobbySlotKind.Empty) {
      return { kind: SeatBindingKind.Vacant };
    }
    if (slot.kind === LobbySlotKind.Cpu) {
      return {
        kind: SeatBindingKind.Bound,
        playerId: `cpu-${chairIndex}`,
        displayName: `CPU ${getWindDisplayLabelForCompassSeatIndex(chairIndex)}`,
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
  readonly ruleset: GameRulesetRegistration;
  readonly matchRevision: number;
  readonly gamePhase: MatchGamePhase;
  readonly record: MatchRecord;
  readonly slots: readonly SlotState[];
  readonly getHumanProfile: (connectionId: string) => LobbyHumanProfile | undefined;
  readonly recipients: Iterable<MatchSnapshotRecipient>;
}): void {
  const seatBindings = getLobbySeatBindings(options.slots, options.getHumanProfile);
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
