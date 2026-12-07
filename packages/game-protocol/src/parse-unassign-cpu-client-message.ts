import { ClientMessageType } from './message-types.js';
import {
  createStringSet,
  parseNumberOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';

export type UnassignCpuClientMessage = {
  readonly type: ClientMessageType.UnassignCpu;
  readonly roomId: string;
  readonly seat: number;
};

export function parseUnassignCpuClientMessage(
  record: Record<string, unknown>,
): UnassignCpuClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.UnassignCpu),
    `UnassignCpuClientMessage expects wire field "type" to be "${ClientMessageType.UnassignCpu}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Unassign CPU message field "roomId" must be a string',
    ),
    seat: parseNumberOrThrow(record['seat'], 'Unassign CPU message field "seat" must be a number'),
  };
}
