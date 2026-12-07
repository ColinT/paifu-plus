import { Injectable, inject, signal } from '@angular/core';
import {
  ClientMessageType,
  encodeJson,
  parseServerMessage,
  type RoomStateServerMessage,
  ServerMessageType,
} from '@paifu/game-protocol';
import { WebSocketEvent } from '@paifu/http';
import { environment } from '../../environments/environment';
import { AuthenticationService } from './authentication.service';
import { authenticateGameServerWebSocket } from './authenticate-game-server-web-socket';

@Injectable({ providedIn: 'root' })
export class GameRoomSessionService {
  private readonly auth = inject(AuthenticationService);
  private socket: WebSocket | null = null;

  readonly roomState = signal<RoomStateServerMessage | null>(null);
  readonly connectionError = signal<string | null>(null);

  readonly defaultRulesetId = 'lobby-four';

  async connectCreateRoom(): Promise<string> {
    const socket = await this.getOpenWebSocket();
    socket.send(
      encodeJson({
        type: ClientMessageType.CreateRoom,
        rulesetId: this.defaultRulesetId,
      }),
    );
    const state = await this.waitForFirstRoomState(socket);
    return state.roomId;
  }

  async connectJoinRoom(roomId: string): Promise<void> {
    const socket = await this.getOpenWebSocket();
    socket.send(encodeJson({ type: ClientMessageType.JoinRoom, roomId }));
    await this.waitForRoomState(socket, roomId);
  }

  /** Idempotent: lobby create/join already set `roomState`; deep links call `connectJoinRoom`. */
  async ensureInRoom(roomId: string): Promise<void> {
    if (this.roomState()?.roomId === roomId) {
      return;
    }
    this.connectionError.set(null);
    try {
      await this.connectJoinRoom(roomId);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not join room';
      this.connectionError.set(message);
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

  disconnect(): void {
    this.socket?.close();
    this.socket = null;
    this.roomState.set(null);
  }

  private async getOpenWebSocket(): Promise<WebSocket> {
    this.disconnect();
    this.connectionError.set(null);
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
    const socket = new WebSocket(base);
    this.socket = socket;

    await new Promise<void>((resolve, reject) => {
      socket.addEventListener(WebSocketEvent.Open, () => resolve());
      socket.addEventListener(WebSocketEvent.Error, () => reject(new Error('WebSocket failed')));
    });

    try {
      await authenticateGameServerWebSocket(socket, token);
    } catch (authenticationError) {
      const message =
        authenticationError instanceof Error
          ? authenticationError.message
          : 'Authentication failed';
      this.connectionError.set(message);
      socket.close();
      this.socket = null;
      throw new Error(message);
    }

    socket.addEventListener(WebSocketEvent.Message, (event) => {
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

  private waitForFirstRoomState(socket: WebSocket): Promise<RoomStateServerMessage> {
    const existing = this.roomState();
    if (existing) {
      return Promise.resolve(existing);
    }
    return new Promise<RoomStateServerMessage>((resolve, reject) => {
      const onMessage = (event: MessageEvent) => {
        try {
          const message = parseServerMessage(JSON.parse(String(event.data)));
          if (message.type === ServerMessageType.RoomState) {
            cleanup();
            this.roomState.set(message);
            resolve(message);
            return;
          }
          if (message.type === ServerMessageType.ProtocolError) {
            cleanup();
            const errorMessage = message.message;
            this.connectionError.set(errorMessage);
            reject(new Error(errorMessage));
          }
        } catch {
          cleanup();
          this.connectionError.set('Bad server message');
          reject(new Error('Bad server message'));
        }
      };
      const onClose = () => {
        cleanup();
        reject(new Error('WebSocket closed before room state'));
      };
      const cleanup = () => {
        socket.removeEventListener(WebSocketEvent.Message, onMessage);
        socket.removeEventListener(WebSocketEvent.Close, onClose);
      };
      socket.addEventListener(WebSocketEvent.Message, onMessage);
      socket.addEventListener(WebSocketEvent.Close, onClose);
    });
  }

  private waitForRoomState(socket: WebSocket, roomId: string): Promise<RoomStateServerMessage> {
    const existing = this.roomState();
    if (existing?.roomId === roomId) {
      return Promise.resolve(existing);
    }
    return new Promise<RoomStateServerMessage>((resolve, reject) => {
      const onMessage = (event: MessageEvent) => {
        try {
          const message = parseServerMessage(JSON.parse(String(event.data)));
          if (message.type === ServerMessageType.RoomState && message.roomId === roomId) {
            cleanup();
            this.roomState.set(message);
            resolve(message);
            return;
          }
          if (message.type === ServerMessageType.ProtocolError) {
            cleanup();
            const errorMessage = message.message;
            this.connectionError.set(errorMessage);
            reject(new Error(errorMessage));
          }
        } catch {
          cleanup();
          this.connectionError.set('Bad server message');
          reject(new Error('Bad server message'));
        }
      };
      const onClose = () => {
        cleanup();
        reject(new Error('WebSocket closed before room state'));
      };
      const cleanup = () => {
        socket.removeEventListener(WebSocketEvent.Message, onMessage);
        socket.removeEventListener(WebSocketEvent.Close, onClose);
      };
      socket.addEventListener(WebSocketEvent.Message, onMessage);
      socket.addEventListener(WebSocketEvent.Close, onClose);
    });
  }

  private sendRoomMessage(message: {
    type: ClientMessageType.LeaveRoom | ClientMessageType.SetReady | ClientMessageType.CancelReady;
  }): void {
    const roomId = this.roomState()?.roomId;
    if (!this.socket || roomId === undefined) return;
    this.socket.send(encodeJson({ ...message, roomId }));
  }
}
