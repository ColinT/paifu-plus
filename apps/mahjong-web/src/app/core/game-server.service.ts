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

    const ws = new WebSocket(environment.gameServerUrl);
    const ping: ClientMessage = { type: 'ping' };
    const timer = window.setTimeout(() => {
      this.status.set('timeout');
      ws.close();
    }, 4000);

    ws.addEventListener('open', () => {
      ws.send(JSON.stringify(ping));
    });

    ws.addEventListener('message', (ev: MessageEvent<string>) => {
      try {
        const msg = JSON.parse(String(ev.data)) as ServerMessage;
        this.lastEvent.set(msg.type);
        if (msg.type === 'pong') {
          window.clearTimeout(timer);
          this.status.set('ok');
          ws.close();
        } else if (msg.type === 'hello') {
          this.status.set('connected');
        }
      } catch {
        window.clearTimeout(timer);
        this.status.set('error');
        ws.close();
      }
    });

    ws.addEventListener('error', () => {
      window.clearTimeout(timer);
      this.status.set('error');
    });
  }
}
