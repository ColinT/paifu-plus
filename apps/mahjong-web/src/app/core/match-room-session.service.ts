import { Injectable, inject, signal } from '@angular/core';
import {
  ClientMessageType,
  DiscardSource,
  GameActionKind,
  encodeJson,
  parseServerMessage,
  type MatchSnapshot,
  type RoomStateServerMessage,
  ServerMessageType,
} from '@paifu/game-protocol';
import { environment } from '../../environments/environment';
import { AuthenticationService } from './authentication.service';

const ACCESS_TOKEN_QUERY = 'access_token';

@Injectable({ providedIn: 'root' })
export class MatchRoomSessionService {
  private readonly auth = inject(AuthenticationService);
  private socket: WebSocket | null = null;

  readonly roomState = signal<RoomStateServerMessage | null>(null);
  readonly snapshot = signal<MatchSnapshot | null>(null);
  readonly connectionError = signal<string | null>(null);

  readonly defaultRulesetId = 'draw-discard-demo';

  async connect(roomId: string, mode: 'create' | 'join'): Promise<void> {
    this.disconnect();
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
        if (message.type === ServerMessageType.MatchSnapshot) {
          this.snapshot.set(message.snapshot);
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

  assignCpu(seat: number): void {
    const roomId = this.roomState()?.roomId;
    if (!this.socket || roomId === undefined) return;
    this.socket.send(encodeJson({ type: ClientMessageType.AssignCpu, roomId, seat }));
  }

  discardTile(tileIndex: number): void {
    const roomId = this.roomState()?.roomId;
    const snap = this.snapshot();
    if (!this.socket || roomId === undefined || !snap) return;
    const legal = snap.legalActions.find(
      (action) => action.kind === GameActionKind.Discard && action.tile === tileIndex,
    );
    if (!legal || legal.kind !== GameActionKind.Discard) return;
    this.socket.send(
      encodeJson({
        type: ClientMessageType.GameAction,
        roomId,
        action: legal,
      }),
    );
  }

  disconnect(): void {
    this.socket?.close();
    this.socket = null;
    this.roomState.set(null);
    this.snapshot.set(null);
  }
}
