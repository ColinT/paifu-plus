import { Injectable, signal } from '@angular/core';
import {
  ClientMessageType,
  encodeJson,
  parseServerMessage,
  ServerMessageType,
} from '@paifu/game-protocol';
import { WebSocketEvent } from '@paifu/http';
import { environment } from '../../environments/environment';
import { GameServerPingStatus } from './game-server-ping-status';

@Injectable({ providedIn: 'root' })
export class GameServerService {
  readonly isGameServerPingEnabled = environment.isGameServerPingEnabled;
  readonly status = signal<GameServerPingStatus>(GameServerPingStatus.Idle);
  readonly isLastServerMessageReceived = signal(false);
  readonly lastServerMessageType = signal<ServerMessageType>(ServerMessageType.Hello);

  ping(): void {
    if (!this.isGameServerPingEnabled || !environment.gameServerUrl) {
      this.status.set(GameServerPingStatus.Disabled);
      return;
    }

    this.status.set(GameServerPingStatus.Connecting);
    this.isLastServerMessageReceived.set(false);

    const webSocket = new WebSocket(environment.gameServerUrl);
    const timer = window.setTimeout(() => {
      this.status.set(GameServerPingStatus.Timeout);
      webSocket.close();
    }, 4000);

    webSocket.addEventListener(WebSocketEvent.Open, () => {
      webSocket.send(encodeJson({ type: ClientMessageType.Ping }));
    });

    webSocket.addEventListener(WebSocketEvent.Message, (messageEvent: MessageEvent<string>) => {
      try {
        const serverMessage = parseServerMessage(JSON.parse(String(messageEvent.data)));
        this.lastServerMessageType.set(serverMessage.type);
        this.isLastServerMessageReceived.set(true);
        if (serverMessage.type === ServerMessageType.Pong) {
          window.clearTimeout(timer);
          this.status.set(GameServerPingStatus.Ok);
          webSocket.close();
        } else if (serverMessage.type === ServerMessageType.Hello) {
          this.status.set(GameServerPingStatus.Connected);
        }
      } catch {
        window.clearTimeout(timer);
        this.status.set(GameServerPingStatus.Error);
        webSocket.close();
      }
    });

    webSocket.addEventListener(WebSocketEvent.Error, () => {
      window.clearTimeout(timer);
      this.status.set(GameServerPingStatus.Error);
    });
  }
}
