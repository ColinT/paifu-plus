import { Injectable, signal } from '@angular/core';
import {
  ClientMessageType,
  ServerMessageType,
  getEncodedMessage,
  getServerMessage,
  type ClientMessage,
} from '@paifu/game-protocol';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class GameServerService {
  readonly isGameServerPingEnabled = environment.isGameServerPingEnabled;
  readonly status = signal('idle');
  readonly lastEvent = signal('');

  ping(): void {
    if (!this.isGameServerPingEnabled || !environment.gameServerUrl) {
      this.status.set('disabled');
      return;
    }

    this.status.set('connecting');
    this.lastEvent.set('');

    const webSocket = new WebSocket(environment.gameServerUrl);
    const ping: ClientMessage = { type: ClientMessageType.Ping };
    const timer = window.setTimeout(() => {
      this.status.set('timeout');
      webSocket.close();
    }, 4000);

    webSocket.addEventListener('open', () => {
      webSocket.send(getEncodedMessage(ping));
    });

    webSocket.addEventListener('message', (messageEvent: MessageEvent<string>) => {
      try {
        const serverMessage = getServerMessage(JSON.parse(String(messageEvent.data)));
        if (!serverMessage) {
          this.status.set('error');
          webSocket.close();
          return;
        }
        this.lastEvent.set(serverMessage.type);
        if (serverMessage.type === ServerMessageType.Pong) {
          window.clearTimeout(timer);
          this.status.set('ok');
          webSocket.close();
        } else if (serverMessage.type === ServerMessageType.Hello) {
          this.status.set('connected');
        }
      } catch {
        window.clearTimeout(timer);
        this.status.set('error');
        webSocket.close();
      }
    });

    webSocket.addEventListener('error', () => {
      window.clearTimeout(timer);
      this.status.set('error');
    });
  }
}