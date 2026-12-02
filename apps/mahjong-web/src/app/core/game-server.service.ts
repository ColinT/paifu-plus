import { Injectable, signal } from '@angular/core';
import {
  ClientMessageType,
  ServerMessageType,
  getEncodedMessage,
  getServerMessage,
  type ClientMessage,
} from '@paifu/game-protocol';
import { environment } from '../../environments/environment';
import { GameServerPingStatus } from './game-server-ping-status';

@Injectable({ providedIn: 'root' })
export class GameServerService {
  readonly isGameServerPingEnabled = environment.isGameServerPingEnabled;
  readonly status = signal<GameServerPingStatus>(GameServerPingStatus.Idle);
  readonly lastServerMessageType = signal<ServerMessageType | null>(null);

  ping(): void {
    if (!this.isGameServerPingEnabled || !environment.gameServerUrl) {
      this.status.set(GameServerPingStatus.Disabled);
      return;
    }

    this.status.set(GameServerPingStatus.Connecting);
    this.lastServerMessageType.set(null);

    const webSocket = new WebSocket(environment.gameServerUrl);
    const ping: ClientMessage = { type: ClientMessageType.Ping };
    const timer = window.setTimeout(() => {
      this.status.set(GameServerPingStatus.Timeout);
      webSocket.close();
    }, 4000);

    webSocket.addEventListener('open', () => {
      webSocket.send(getEncodedMessage(ping));
    });

    webSocket.addEventListener('message', (messageEvent: MessageEvent<string>) => {
      try {
        const serverMessage = getServerMessage(JSON.parse(String(messageEvent.data)));
        if (!serverMessage) {
          this.status.set(GameServerPingStatus.Error);
          webSocket.close();
          return;
        }
        this.lastServerMessageType.set(serverMessage.type);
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

    webSocket.addEventListener('error', () => {
      window.clearTimeout(timer);
      this.status.set(GameServerPingStatus.Error);
    });
  }
}
