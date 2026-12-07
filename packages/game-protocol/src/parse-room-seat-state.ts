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
    return { occupied: false, ready: false };
  }
  return {
    occupied: true,
    playerId: parseStringOrThrow(
      record['playerId'],
      roomStateSeatFieldMessage(seatPath, 'playerId', 'string'),
    ),
    displayName: parseStringOrThrow(
      record['displayName'],
      roomStateSeatFieldMessage(seatPath, 'displayName', 'string'),
    ),
    ready: parseBooleanOrThrow(
      record['ready'],
      roomStateSeatFieldMessage(seatPath, 'ready', 'boolean'),
    ),
  };
}

export function parseRoomSeatStates(raw: unknown, seatCount: number): readonly RoomSeatState[] {
  if (!Array.isArray(raw) || raw.length !== seatCount) {
    throw new Error(`Room state message field "seats" must be an array of length ${seatCount}`);
  }
  return raw.map((entry, index) => parseRoomSeatState(entry, `seats[${index}]`));
}
