import { parseRecordOrThrow, parseStringOrThrow } from '@paifu/parse';

export type RoomSeatState = {
  readonly occupied: boolean;
  readonly playerId: string | null;
  readonly displayName: string | null;
  readonly ready: boolean;
};

function parseBooleanField(value: unknown, fieldPath: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`${fieldPath} must be a boolean`);
  }
  return value;
}

function parseOptionalString(value: unknown, fieldPath: string): string | null {
  if (value === null || value === undefined) return null;
  return parseStringOrThrow(value, `${fieldPath} must be a string when present`);
}

export function parseRoomSeatState(raw: unknown, fieldPath: string): RoomSeatState {
  const record = parseRecordOrThrow(raw, `${fieldPath} must be an object`);
  const occupied = parseBooleanField(record['occupied'], `${fieldPath}.occupied`);
  const ready = parseBooleanField(record['ready'], `${fieldPath}.ready`);
  if (!occupied) {
    if (ready) {
      throw new Error(`${fieldPath}.ready must be false when seat is empty`);
    }
    if (record['playerId'] != null || record['displayName'] != null) {
      throw new Error(`${fieldPath} player fields must be null when seat is empty`);
    }
    return { occupied: false, playerId: null, displayName: null, ready: false };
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
