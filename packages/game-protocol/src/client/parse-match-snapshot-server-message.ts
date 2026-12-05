import { ServerMessageType } from '../message-types.js';
import { createStringSet, parseStringFromSetOrThrow, parseStringOrThrow } from '@paifu/parse';
import type { MatchSnapshot } from './parse-match-snapshot.js';
import { parseMatchSnapshot } from './parse-match-snapshot.js';

export type MatchSnapshotServerMessage = {
  readonly type: ServerMessageType.MatchSnapshot;
  readonly roomId: string;
  readonly snapshot: MatchSnapshot;
};

export function parseMatchSnapshotServerMessage(
  record: Record<string, unknown>,
): MatchSnapshotServerMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.MatchSnapshot),
    `MatchSnapshotServerMessage expects wire field "type" to be "${ServerMessageType.MatchSnapshot}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(record['roomId'], 'Match snapshot field "roomId" must be a string'),
    snapshot: parseMatchSnapshot(record['snapshot']),
  };
}
