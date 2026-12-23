import type WebSocket from 'ws';
import { encodeJson, ProtocolErrorCode, ServerMessageType } from '@paifu/game-protocol';

export function sendProtocolError(
  webSocket: WebSocket,
  code: ProtocolErrorCode,
  message: string,
): void {
  webSocket.send(encodeJson({ type: ServerMessageType.ProtocolError, code, message }));
}

export function sendRoomActionError(webSocket: WebSocket, message: string): void {
  sendProtocolError(webSocket, ProtocolErrorCode.BadMessage, message);
}
