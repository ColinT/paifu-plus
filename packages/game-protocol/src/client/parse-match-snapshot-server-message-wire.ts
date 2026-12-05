import { ServerMessageType } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';
import type { MatchSnapshotWire } from './parse-match-snapshot-wire.js';
import { parseMatchSnapshotWire } from './parse-match-snapshot-wire.js';

export type MatchSnapshotServerMessageWire = {
  readonly type: ServerMessageType.MatchSnapshot;
  readonly roomId: string;
  readonly snapshot: MatchSnapshotWire;
};

export function parseMatchSnapshotServerMessageWire(
  record: Record<string, unknown>,
): MatchSnapshotServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.MatchSnapshot),
    `MatchSnapshotServerMessage expects wire field "type" to be "${ServerMessageType.MatchSnapshot}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(record['roomId'], 'Match snapshot field "roomId" must be a string'),
    snapshot: parseMatchSnapshotWire(record['snapshot']),
  };
}
