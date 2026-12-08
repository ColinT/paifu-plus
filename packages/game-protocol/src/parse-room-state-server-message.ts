import { MatchGamePhase } from './match-game-phase.js';
import { ServerMessageType } from './message-types.js';
import {
  createStringSet,
  parseBooleanOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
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
  readonly selfSeat: number;
  readonly isReadyToStart: boolean;
  readonly gamePhase: MatchGamePhase;
};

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
    isReadyToStart: parseBooleanOrThrow(
      record['isReadyToStart'],
      'Room state message field "isReadyToStart" must be a boolean',
    ),
    gamePhase: parseStringFromEnumOrThrow(
      record['gamePhase'],
      MatchGamePhase,
      `Room state gamePhase must be one of: ${stringEnumAllowedList(MatchGamePhase)}`,
    ),
  };
}
