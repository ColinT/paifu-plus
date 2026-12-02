import { Injectable, signal } from '@angular/core';
import type { ClientMessage, ServerMessage } from '@paifu/game-protocol';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class GameServerService {
  readonly enabled = environment.gameServerPing;
  readonly status = signal('idle');
  readonly lastEvent = signal('');

  ping(): void {
    if (!this.enabled || !environment.gameServerUrl) {
      this.status.set('disabled');
      return;
    }

    this.status.set('connecting');
    this.lastEvent.set('');

    const webSocket = new WebSocket(environment.gameServerUrl);
    const ping: ClientMessage = { type: 'ping' };
    const timer = window.setTimeout(() => {
      this.status.set('timeout');
      webSocket.close();
    }, 4000);

    webSocket.addEventListener('open', () => {
      webSocket.send(JSON.stringify(ping));
    });

    webSocket.addEventListener('message', (messageEvent: MessageEvent<string>) => {
      try {
        const serverMessage = JSON.parse(String(messageEvent.data)) as ServerMessage;
        this.lastEvent.set(serverMessage.type);
        if (serverMessage.type === 'pong') {
          window.clearTimeout(timer);
          this.status.set('ok');
          webSocket.close();
        } else if (serverMessage.type === 'hello') {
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
