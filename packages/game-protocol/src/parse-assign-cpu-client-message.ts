import { ClientMessageType } from './message-types.js';
import {
  createStringSet,
  parseNumberOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';

export type AssignCpuClientMessage = {
  readonly type: ClientMessageType.AssignCpu;
  readonly roomId: string;
  readonly seat: number;
};

export function parseAssignCpuClientMessage(
  record: Record<string, unknown>,
): AssignCpuClientMessage {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ClientMessageType.AssignCpu),
    `AssignCpuClientMessage expects wire field "type" to be "${ClientMessageType.AssignCpu}"`,
  );
  const seat = parseNumberOrThrow(
    record['seat'],
    'Assign CPU message field "seat" must be a number',
  );
  if (seat < 0 || seat > 3 || !Number.isInteger(seat)) {
    throw new Error('Assign CPU message field "seat" must be an integer 0..3');
  }
  return {
    type: wireType,
    roomId: parseStringOrThrow(
      record['roomId'],
      'Assign CPU message field "roomId" must be a string',
    ),
    seat,
  };
}
