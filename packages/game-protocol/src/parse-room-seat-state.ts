import { parseRecordOrThrow, parseStringOrThrow } from '@paifu/parse';

export type EmptyRoomSeatState = {
  readonly occupied: false;
  readonly ready: false;
};

export type OccupiedRoomSeatState = {
  readonly occupied: true;
  readonly playerId: string;
  readonly displayName: string;
  readonly ready: boolean;
};

export type RoomSeatState = EmptyRoomSeatState | OccupiedRoomSeatState;

function parseBooleanField(value: unknown, fieldPath: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`${fieldPath} must be a boolean`);
  }
  return value;
}

export function parseRoomSeatState(raw: unknown, fieldPath: string): RoomSeatState {
  const record = parseRecordOrThrow(raw, `${fieldPath} must be an object`);
  const occupied = parseBooleanField(record['occupied'], `${fieldPath}.occupied`);
  const ready = parseBooleanField(record['ready'], `${fieldPath}.ready`);
  if (!occupied) {
    if (ready) {
      throw new Error(`${fieldPath}.ready must be false when seat is empty`);
    }
    if (record['playerId'] !== undefined || record['displayName'] !== undefined) {
      throw new Error(`${fieldPath} must not include player fields when seat is empty`);
    }
    return { occupied: false, ready: false };
  }
  return {
    occupied: true,
    playerId: parseStringOrThrow(record['playerId'], `${fieldPath}.playerId must be a string`),
    displayName: parseStringOrThrow(
      record['displayName'],
      `${fieldPath}.displayName must be a string`,
    ),
    ready,
  };
}

export function parseRoomSeatStates(raw: unknown, seatCount: number): readonly RoomSeatState[] {
  if (!Array.isArray(raw) || raw.length !== seatCount) {
    throw new Error(`Room state seats must be an array of length ${seatCount}`);
  }
  return raw.map((entry, index) => parseRoomSeatState(entry, `seats[${index}]`));
}
