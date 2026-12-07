import { parseBooleanOrThrow, parseRecordOrThrow } from '@paifu/parse';
import { parsePlayer, type Player } from './parse-player.js';

export type EmptySnapshotSeatState = {
  readonly occupied: false;
};

export type OccupiedSnapshotSeatState = {
  readonly occupied: true;
  readonly player: Player;
};

export type SnapshotSeatState = EmptySnapshotSeatState | OccupiedSnapshotSeatState;

function snapshotSeatFieldMessage(seatPath: string, fieldName: string, typeName: string): string {
  return `snapshot seat ${seatPath} field "${fieldName}" must be a ${typeName}`;
}

export function parseSnapshotSeatState(raw: unknown, seatPath: string): SnapshotSeatState {
  if (raw === null) {
    return { occupied: false };
  }
  const record = parseRecordOrThrow(raw, `snapshot seat ${seatPath} must be an object`);
  if (record['occupied'] === undefined) {
    return { occupied: true, player: parsePlayer(raw) };
  }
  const occupied = parseBooleanOrThrow(
    record['occupied'],
    snapshotSeatFieldMessage(seatPath, 'occupied', 'boolean'),
  );
  if (!occupied) {
    return { occupied: false };
  }
  return {
    occupied: true,
    player: parsePlayer(record['player']),
  };
}

export function parseSnapshotSeatStates(raw: unknown): readonly SnapshotSeatState[] {
  if (!Array.isArray(raw) || raw.length !== 4) {
    throw new Error('snapshot.seats must be an array of length 4');
  }
  return raw.map((entry, index) => parseSnapshotSeatState(entry, `seats[${index}]`));
}
