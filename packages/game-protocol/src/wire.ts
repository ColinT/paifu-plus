import type { ClientMessage, ServerMessage } from './message-types.js';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function getEncodedWire(payload: ClientMessage | ServerMessage): string {
  return JSON.stringify(payload);
}
