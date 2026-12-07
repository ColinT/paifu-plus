import type { ClientMessage, ServerMessage } from './message-types.js';

export function encodeJson(payload: ClientMessage | ServerMessage): string {
  return JSON.stringify(payload);
}
