import { parseBooleanOrThrow, parseRecordOrThrow, parseStringOrThrow } from '@paifu/parse';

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

export function parseRoomSeatState(raw: unknown, fieldPath: string): RoomSeatState {
  const record = parseRecordOrThrow(raw, `${fieldPath} must be an object`);
  const occupied = parseBooleanOrThrow(
    record['occupied'],
    `${fieldPath}.occupied must be a boolean`,
  );
  if (!occupied) {
    return { occupied: false, ready: false };
  }
  const ready = parseBooleanOrThrow(record['ready'], `${fieldPath}.ready must be a boolean`);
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
