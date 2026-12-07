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
  readonly roomDisbandedReason = signal<string | null>(null);

  readonly defaultRulesetId = 'lobby-four';

  async connect(roomId: string, mode: 'create' | 'join'): Promise<void> {
    this.disconnect();
    this.roomDisbandedReason.set(null);
    const user = this.auth.user();
    if (!user) {
      this.connectionError.set('Sign in required');
      return;
    }
    const token = await user.getIdToken();
    const base = environment.gameServerUrl;
    if (!base) {
      this.connectionError.set('gameServerUrl not configured');
      return;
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
        if (message.type === ServerMessageType.RoomDisbanded) {
          this.roomDisbandedReason.set(message.reason);
          this.roomState.set(null);
        }
      } catch {
        this.connectionError.set('Bad server message');
      }
    });

    if (mode === 'create') {
      socket.send(
        encodeJson({
          type: ClientMessageType.CreateRoom,
          roomId,
          rulesetId: this.defaultRulesetId,
        }),
      );
    } else {
      socket.send(encodeJson({ type: ClientMessageType.JoinRoom, roomId }));
    }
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

  disbandRoom(): void {
    this.sendRoomMessage({ type: ClientMessageType.DisbandRoom });
    this.roomState.set(null);
  }

  disconnect(): void {
    this.socket?.close();
    this.socket = null;
    this.roomState.set(null);
  }

  private sendRoomMessage(message: {
    type:
      | ClientMessageType.LeaveRoom
      | ClientMessageType.DisbandRoom
      | ClientMessageType.SetReady
      | ClientMessageType.CancelReady;
  }): void {
    const roomId = this.roomState()?.roomId;
    if (!this.socket || roomId === undefined) return;
    this.socket.send(encodeJson({ ...message, roomId }));
  }
}