import {
  parseBooleanOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { RoomSeatKind } from './room-seat-kind.js';

export type EmptyRoomSeatState = {
  readonly occupied: false;
};

export type HumanRoomSeatState = {
  readonly occupied: true;
  readonly kind: RoomSeatKind.Human;
  readonly playerId: string;
  readonly displayName: string;
  readonly isReady: boolean;
};

export type CpuRoomSeatState = {
  readonly occupied: true;
  readonly kind: RoomSeatKind.Cpu;
  readonly isReady: true;
};

export type RoomSeatState = EmptyRoomSeatState | HumanRoomSeatState | CpuRoomSeatState;

function roomStateSeatFieldMessage(seatPath: string, fieldName: string, typeName: string): string {
  return `Room state seat ${seatPath} field "${fieldName}" must be a ${typeName}`;
}

export function parseRoomSeatState(raw: unknown, seatPath: string): RoomSeatState {
  const record = parseRecordOrThrow(raw, `Room state seat ${seatPath} must be an object`);
  const occupied = parseBooleanOrThrow(
    record['occupied'],
    roomStateSeatFieldMessage(seatPath, 'occupied', 'boolean'),
  );
  if (!occupied) {
    return { occupied: false };
  }
  const kind = parseStringFromEnumOrThrow(
    record['kind'],
    RoomSeatKind,
    `Room state seat ${seatPath} field "kind" must be one of: ${stringEnumAllowedList(RoomSeatKind)}`,
  );
  if (kind === RoomSeatKind.Cpu) {
    return { occupied: true, kind: RoomSeatKind.Cpu, isReady: true };
  }
  return {
    occupied: true,
    kind: RoomSeatKind.Human,
    playerId: parseStringOrThrow(
      record['playerId'],
      roomStateSeatFieldMessage(seatPath, 'playerId', 'string'),
    ),
    displayName: parseStringOrThrow(
      record['displayName'],
      roomStateSeatFieldMessage(seatPath, 'displayName', 'string'),
    ),
    isReady: parseBooleanOrThrow(
      record['isReady'],
      roomStateSeatFieldMessage(seatPath, 'isReady', 'boolean'),
    ),
  };
}

export function parseRoomSeatStates(raw: unknown, seatCount: number): readonly RoomSeatState[] {
  if (!Array.isArray(raw) || raw.length !== seatCount) {
    throw new Error(`Room state message field "seats" must be an array of length ${seatCount}`);
  }
  return raw.map((entry, index) => parseRoomSeatState(entry, `seats[${index}]`));
}
