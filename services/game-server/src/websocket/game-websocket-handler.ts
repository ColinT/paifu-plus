import { randomUUID } from 'node:crypto';
import type WebSocket from 'ws';
import {
  GameActionClientMessage,
  getClientMessage,
  JoinRoomClientMessage,
  PingClientMessage,
  PongServerMessage,
  ProtocolErrorServerMessage,
} from '@paifu/game-protocol';
import type { MatchRoomManager } from '../match/match-room-manager.js';

export function attachGameWebSocketHandler(
  webSocket: WebSocket,
  roomManager: MatchRoomManager,
): void {
  const connectionId = randomUUID();
  const guestId = `guest:${connectionId.slice(0, 8)}`;

  webSocket.on('message', (data) => {
    try {
      const clientMessage = getClientMessage(JSON.parse(String(data)));
      if (clientMessage instanceof PingClientMessage) {
        webSocket.send(new PongServerMessage().getEncoded());
        return;
      }
      if (clientMessage instanceof JoinRoomClientMessage) {
        const error = roomManager.joinRoom(
          connectionId,
          clientMessage.roomId,
          clientMessage.rulesetId,
          guestId,
          `Player ${guestId.slice(-4)}`,
          webSocket,
        );
        if (error) {
          webSocket.send(new ProtocolErrorServerMessage('join_failed', error).getEncoded());
        }
        return;
      }
      if (clientMessage instanceof GameActionClientMessage) {
        roomManager.routeGameAction(connectionId, clientMessage.roomId, clientMessage.action);
        return;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'invalid message';
      webSocket.send(new ProtocolErrorServerMessage('bad_message', message).getEncoded());
    }
  });

  webSocket.on('close', () => {
    roomManager.leaveConnection(connectionId);
  });
}
