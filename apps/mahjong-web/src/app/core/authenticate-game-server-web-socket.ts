import {
  ClientMessageType,
  encodeJson,
  parseServerMessage,
  ProtocolErrorCode,
  ServerMessageType,
} from '@paifu/game-protocol';
import { WebSocketEvent } from '@paifu/http';

/** Sends `authenticate` and resolves when the server responds with `authenticated`. */
export function authenticateGameServerWebSocket(
  webSocket: WebSocket,
  idToken: string,
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const onMessage = (messageEvent: MessageEvent) => {
      try {
        const serverMessage = parseServerMessage(JSON.parse(String(messageEvent.data)));
        if (serverMessage.type === ServerMessageType.Authenticated) {
          cleanup();
          resolve();
          return;
        }
        if (
          serverMessage.type === ServerMessageType.ProtocolError &&
          serverMessage.code === ProtocolErrorCode.Unauthenticated
        ) {
          cleanup();
          reject(new Error(serverMessage.message));
        }
      } catch {
        // Wait for a definitive auth response.
      }
    };
    const onClose = () => {
      cleanup();
      reject(new Error('WebSocket closed before authentication'));
    };
    const cleanup = () => {
      webSocket.removeEventListener(WebSocketEvent.Message, onMessage);
      webSocket.removeEventListener(WebSocketEvent.Close, onClose);
    };

    webSocket.addEventListener(WebSocketEvent.Message, onMessage);
    webSocket.addEventListener(WebSocketEvent.Close, onClose);
    webSocket.send(encodeJson({ type: ClientMessageType.Authenticate, idToken }));
  });
}
