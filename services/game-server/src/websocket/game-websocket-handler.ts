import { randomUUID } from 'node:crypto';
import type WebSocket from 'ws';
import {
  GameActionClientMessage,
  getClientMessage,
  JoinRoomClientMessage,
  PingClientMessage,
  PongServerMessage,
  ProtocolErrorCode,
  ProtocolErrorServerMessage,
} from '@paifu/game-protocol';
import {
  FirebaseAuthUnavailableError,
  FirebaseIdTokenInvalidError,
  verifyFirebaseIdToken,
} from '../auth/verify-firebase-id-token.js';
import type { MatchRoomManager } from '../match/match-room-manager.js';

export interface GameWebSocketHandlerOptions {
  readonly isFirebaseReady: boolean;
}

export function attachGameWebSocketHandler(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
  options: GameWebSocketHandlerOptions,
): void {
  const connectionId = randomUUID();

  webSocket.on('message', (data) => {
    void (async () => {
      try {
        const clientMessage = getClientMessage(JSON.parse(String(data)));
        if (clientMessage instanceof PingClientMessage) {
          webSocket.send(new PongServerMessage().getEncoded());
          return;
        }
        if (clientMessage instanceof JoinRoomClientMessage) {
          await handleJoinRoom(webSocket, roomManager, connectionId, clientMessage, options);
          return;
        }
        if (clientMessage instanceof GameActionClientMessage) {
          roomManager.routeGameAction(connectionId, clientMessage.roomId, clientMessage.action);
          return;
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'invalid message';
        webSocket.send(
          new ProtocolErrorServerMessage(ProtocolErrorCode.BadMessage, message).getEncoded(),
        );
      }
    })();
  });

  webSocket.on('close', () => {
    roomManager.leaveConnection(connectionId);
  });
}

async function handleJoinRoom(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
  connectionId: string,
  clientMessage: JoinRoomClientMessage,
  options: GameWebSocketHandlerOptions,
): Promise<void> {
  if (!options.isFirebaseReady) {
    webSocket.send(
      new ProtocolErrorServerMessage(
        ProtocolErrorCode.ServiceUnavailable,
        'Firebase Admin is not configured on the game server.',
      ).getEncoded(),
    );
    return;
  }

  let decoded;
  try {
    decoded = await verifyFirebaseIdToken(clientMessage.idToken);
  } catch (error) {
    if (error instanceof FirebaseAuthUnavailableError) {
      webSocket.send(
        new ProtocolErrorServerMessage(
          ProtocolErrorCode.ServiceUnavailable,
          error.message,
        ).getEncoded(),
      );
      return;
    }
    if (error instanceof FirebaseIdTokenInvalidError) {
      webSocket.send(
        new ProtocolErrorServerMessage(
          ProtocolErrorCode.Unauthenticated,
          error.message,
        ).getEncoded(),
      );
      return;
    }
    throw error;
  }

  const playerId = decoded.uid;
  const displayName =
    clientMessage.displayName?.trim() ||
    (typeof decoded.name === 'string' ? decoded.name.trim() : '') ||
    `Player ${playerId.slice(-4)}`;

  const error = roomManager.joinRoom(
    connectionId,
    clientMessage.roomId,
    clientMessage.rulesetId,
    playerId,
    displayName,
    webSocket,
  );
  if (error) {
    webSocket.send(
      new ProtocolErrorServerMessage(ProtocolErrorCode.JoinFailed, error).getEncoded(),
    );
  }
}
