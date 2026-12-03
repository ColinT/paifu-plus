import type { ClientMessage, ServerMessage } from './message-types.js';

export function getEncodedWire(payload: ClientMessage | ServerMessage): string {
  return JSON.stringify(payload);
}
