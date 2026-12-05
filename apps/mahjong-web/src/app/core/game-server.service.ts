import { Injectable, signal } from '@angular/core';
import {
  ClientMessageType,
  getEncodedWire,
  parseServerMessageWire,
  ServerMessageType,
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
    const timer = window.setTimeout(() => {
      this.status.set(GameServerPingStatus.Timeout);
      webSocket.close();
    }, 4000);

    webSocket.addEventListener('open', () => {
      webSocket.send(getEncodedWire({ type: ClientMessageType.Ping }));
    });

    webSocket.addEventListener('message', (messageEvent: MessageEvent<string>) => {
      try {
        const serverMessage = parseServerMessageWire(JSON.parse(String(messageEvent.data)));
        this.lastServerMessageType.set(serverMessage.type);
        this.isLastServerMessageReceived.set(true);
        switch (serverMessage.type) {
          case ServerMessageType.Pong:
            window.clearTimeout(timer);
            this.status.set(GameServerPingStatus.Ok);
            webSocket.close();
            break;
          case ServerMessageType.Hello:
            this.status.set(GameServerPingStatus.Connected);
            break;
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
