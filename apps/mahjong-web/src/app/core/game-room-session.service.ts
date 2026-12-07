import { Injectable, inject, signal } from '@angular/core';
import {
  ClientMessageType,
  encodeJson,
  parseServerMessage,
  type RoomStateServerMessage,
  ServerMessageType,
} from '@paifu/game-protocol';
import { environment } from '../../environments/environment';
import { AuthenticationService } from './authentication.service';

const ACCESS_TOKEN_QUERY = 'access_token';

@Injectable({ providedIn: 'root' })
export class GameRoomSessionService {
  private readonly auth = inject(AuthenticationService);
  private socket: WebSocket | null = null;

  readonly roomState = signal<RoomStateServerMessage | null>(null);
  readonly connectionError = signal<string | null>(null);

  readonly defaultRulesetId = 'lobby-four';

  async connectCreateRoom(roomId: string): Promise<void> {
    const socket = await this.getOpenWebSocket();
    socket.send(
      encodeJson({
        type: ClientMessageType.CreateRoom,
        roomId,
        rulesetId: this.defaultRulesetId,
      }),
    );
  }

  async connectJoinRoom(roomId: string): Promise<void> {
    const socket = await this.getOpenWebSocket();
    socket.send(encodeJson({ type: ClientMessageType.JoinRoom, roomId }));
  }

  setReady(): void {
    this.sendRoomMessage({ type: ClientMessageType.SetReady });
  }

  cancelReady(): void {
    this.sendRoomMessage({ type: ClientMessageType.CancelReady });
  }

  leaveRoom(): void {
    this.sendRoomMessage({ type: ClientMessageType.LeaveRoom });
    this.roomState.set(null);
  }

  disconnect(): void {
    this.socket?.close();
    this.socket = null;
    this.roomState.set(null);
  }

  private async getOpenWebSocket(): Promise<WebSocket> {
    this.disconnect();
    const user = this.auth.user();
    if (!user) {
      this.connectionError.set('Sign in required');
      throw new Error('Sign in required');
    }
    const token = await user.getIdToken();
    const base = environment.gameServerUrl;
    if (!base) {
      this.connectionError.set('gameServerUrl not configured');
      throw new Error('gameServerUrl not configured');
    }
    const url = `${base}?${ACCESS_TOKEN_QUERY}=${encodeURIComponent(token)}`;
    const socket = new WebSocket(url);
    this.socket = socket;

    await new Promise<void>((resolve, reject) => {
      socket.addEventListener('open', () => resolve());
      socket.addEventListener('error', () => reject(new Error('WebSocket failed')));
    });

    socket.addEventListener('message', (event) => {
      try {
        const message = parseServerMessage(JSON.parse(String(event.data)));
        if (message.type === ServerMessageType.RoomState) {
          this.roomState.set(message);
        }
      } catch {
        this.connectionError.set('Bad server message');
      }
    });

    return socket;
  }

  private sendRoomMessage(message: {
    type: ClientMessageType.LeaveRoom | ClientMessageType.SetReady | ClientMessageType.CancelReady;
  }): void {
    const roomId = this.roomState()?.roomId;
    if (!this.socket || roomId === undefined) return;
    this.socket.send(encodeJson({ ...message, roomId }));
  }
}
