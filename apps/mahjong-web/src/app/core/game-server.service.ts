import { Injectable, signal } from '@angular/core';
import {
  HelloServerMessage,
  PingClientMessage,
  PongServerMessage,
  ServerMessageType,
  getServerMessage,
} from '@paifu/game-protocol';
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
    const ping = new PingClientMessage();
    const timer = window.setTimeout(() => {
      this.status.set(GameServerPingStatus.Timeout);
      webSocket.close();
    }, 4000);

    webSocket.addEventListener('open', () => {
      webSocket.send(ping.getEncoded());
    });

    webSocket.addEventListener('message', (messageEvent: MessageEvent<string>) => {
      try {
        const serverMessage = getServerMessage(JSON.parse(String(messageEvent.data)));
        this.lastServerMessageType.set(serverMessage.type);
        this.isLastServerMessageReceived.set(true);
        if (serverMessage instanceof PongServerMessage) {
          window.clearTimeout(timer);
          this.status.set(GameServerPingStatus.Ok);
          webSocket.close();
        } else if (serverMessage instanceof HelloServerMessage) {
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
