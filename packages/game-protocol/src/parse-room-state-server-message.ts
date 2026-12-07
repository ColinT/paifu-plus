import { ServerMessageType } from './message-types.js';
import {
  createStringSet,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';
import { parseRoomSeatStates, type RoomSeatState } from './parse-room-seat-state.js';

export type RoomStateServerMessage = {
  readonly type: ServerMessageType.RoomState;
  readonly roomId: string;
  /** SHA-256 hex digest of shared lobby fields (same for every viewer). */
  readonly revision: string;
  readonly rulesetId: string;
  readonly seatCount: number;
  readonly seats: readonly RoomSeatState[];
  readonly hostSeat: number;
  /** Seat index for the connection that received this message (always seated in lobby). */
  readonly selfSeat: number;
  readonly isReadyToStart: boolean;
};

function parseBooleanField(value: unknown, fieldPath: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`${fieldPath} must be a boolean`);
  }
  return value;
}

export function parseRoomStateServerMessage(raw: unknown): RoomStateServerMessage {
  const record = parseRecordOrThrow(raw, 'Room state message must be an object');
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.RoomState),
    `RoomStateServerMessage expects wire field "type" to be "${ServerMessageType.RoomState}"`,
  );
  const seatCount = parseNumberOrThrow(
    record['seatCount'],
    'Room state message field "seatCount" must be a number',
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Room state message field "roomId" must be a string',
    ),
    revision: parseStringOrThrow(
      record['revision'],
      'Room state message field "revision" must be a string',
    ),
    rulesetId: parseStringOrThrow(
      record['rulesetId'],
      'Room state message field "rulesetId" must be a string',
    ),
    seatCount,
    seats: parseRoomSeatStates(record['seats'], seatCount),
    hostSeat: parseNumberOrThrow(
      record['hostSeat'],
      'Room state message field "hostSeat" must be a number',
    ),
    selfSeat: parseNumberOrThrow(
      record['selfSeat'],
      'Room state message field "selfSeat" must be a number',
    ),
    isReadyToStart: parseBooleanField(record['isReadyToStart'], 'isReadyToStart'),
  };
}
