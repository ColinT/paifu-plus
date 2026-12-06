import { MatchGamePhase } from './match-game-phase.js';
import { ServerMessageType } from './message-types.js';
import { RoomLobbySeatKind } from './room-lobby-seat-kind.js';
import {
  createStringSet,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';

export type RoomStateServerMessage = {
  readonly type: ServerMessageType.RoomState;
  readonly roomId: string;
  readonly revision: number;
  readonly rulesetId: string;
  readonly gamePhase: MatchGamePhase;
  readonly hostSeat: number;
  readonly seatKinds: readonly [
    RoomLobbySeatKind,
    RoomLobbySeatKind,
    RoomLobbySeatKind,
    RoomLobbySeatKind,
  ];
  readonly selfSeat: number | null;
  readonly allSeatsFilled: boolean;
};

function parseSeatKinds(raw: unknown): RoomStateServerMessage['seatKinds'] {
  if (!Array.isArray(raw) || raw.length !== 4) {
    throw new Error('Room state message field "seatKinds" must be an array of length 4');
  }
  const kinds = raw.map((entry, index) =>
    parseStringFromEnumOrThrow(
      entry,
      RoomLobbySeatKind,
      `Room state seatKinds[${index}] must be one of: ${stringEnumAllowedList(RoomLobbySeatKind)}`,
    ),
  );
  return [kinds[0]!, kinds[1]!, kinds[2]!, kinds[3]!];
}

export function parseRoomStateServerMessage(raw: unknown): RoomStateServerMessage {
  const record = parseRecordOrThrow(raw, 'Room state message must be an object');
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.RoomState),
    `RoomStateServerMessage expects wire field "type" to be "${ServerMessageType.RoomState}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Room state message field "roomId" must be a string',
    ),
    revision: parseNumberOrThrow(
      record['revision'],
      'Room state message field "revision" must be a number',
    ),
    rulesetId: parseStringOrThrow(
      record['rulesetId'],
      'Room state message field "rulesetId" must be a string',
    ),
    gamePhase: parseStringFromEnumOrThrow(
      record['gamePhase'],
      MatchGamePhase,
      `Room state gamePhase must be one of: ${stringEnumAllowedList(MatchGamePhase)}`,
    ),
    hostSeat: parseNumberOrThrow(
      record['hostSeat'],
      'Room state message field "hostSeat" must be a number',
    ),
    seatKinds: parseSeatKinds(record['seatKinds']),
    selfSeat:
      record['selfSeat'] === null || record['selfSeat'] === undefined
        ? null
        : parseNumberOrThrow(record['selfSeat'], 'Room state selfSeat must be a number'),
    allSeatsFilled: Boolean(record['allSeatsFilled']),
  };
}
