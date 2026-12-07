import { Injectable, inject, signal } from '@angular/core';
import {
  ClientMessageType,
  GameActionKind,
  MatchGamePhase,
  encodeJson,
  parseServerMessage,
  type MatchSnapshot,
  type RoomStateServerMessage,
  ServerMessageType,
} from '@paifu/game-protocol';
import { RulesetId } from '@paifu/rulesets';
import { WebSocketEvent } from '@paifu/http';
import { environment } from '../../environments/environment';
import { AuthenticationService } from './authentication.service';
import { authenticateGameServerWebSocket } from './authenticate-game-server-web-socket';

@Injectable({ providedIn: 'root' })
export class GameRoomSessionService {
  private readonly auth = inject(AuthenticationService);
  private socket: WebSocket | null = null;

  readonly roomState = signal<RoomStateServerMessage | null>(null);
  readonly snapshot = signal<MatchSnapshot | null>(null);
  readonly connectionError = signal<string | null>(null);
  readonly kickedMessage = signal<string | null>(null);

  readonly defaultRulesetId = RulesetId.DrawDiscardDemo;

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
    this.snapshot.set(null);
  }

  assignCpu(seat: number): void {
    this.sendRoomMessage({ type: ClientMessageType.AssignCpu, seat });
  }

  unassignCpu(seat: number): void {
    this.sendRoomMessage({ type: ClientMessageType.UnassignCpu, seat });
  }

  kickPlayer(seat: number): void {
    this.sendRoomMessage({ type: ClientMessageType.KickPlayer, seat });
  }

  startMatch(): void {
    this.sendRoomMessage({ type: ClientMessageType.StartMatch });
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

  private async getOpenWebSocket(): Promise<WebSocket> {
    this.disconnect();
    this.connectionError.set(null);
    this.kickedMessage.set(null);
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
          if (message.gamePhase === MatchGamePhase.Waiting) {
            this.snapshot.set(null);
          }
        }
        if (message.type === ServerMessageType.MatchSnapshot) {
          this.snapshot.set(message.snapshot);
        }
        if (message.type === ServerMessageType.RoomKicked) {
          this.kickedMessage.set(message.reason);
          this.roomState.set(null);
          this.snapshot.set(null);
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
    return this.waitForRoomStateOnSocket(socket, undefined);
  }

  private waitForRoomState(socket: WebSocket, roomId: string): Promise<RoomStateServerMessage> {
    const existing = this.roomState();
    if (existing?.roomId === roomId) {
      return Promise.resolve(existing);
    }
    return this.waitForRoomStateOnSocket(socket, roomId);
  }

  private waitForRoomStateOnSocket(
    socket: WebSocket,
    roomId: string | undefined,
  ): Promise<RoomStateServerMessage> {
    return new Promise<RoomStateServerMessage>((resolve, reject) => {
      const onMessage = (event: MessageEvent) => {
        try {
          const message = parseServerMessage(JSON.parse(String(event.data)));
          if (message.type === ServerMessageType.RoomState) {
            if (roomId !== undefined && message.roomId !== roomId) {
              return;
            }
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

  private sendRoomMessage(
    message:
      | { type: ClientMessageType.LeaveRoom }
      | { type: ClientMessageType.SetReady }
      | { type: ClientMessageType.CancelReady }
      | { type: ClientMessageType.AssignCpu; seat: number }
      | { type: ClientMessageType.UnassignCpu; seat: number }
      | { type: ClientMessageType.KickPlayer; seat: number }
      | { type: ClientMessageType.StartMatch },
  ): void {
    const roomId = this.roomState()?.roomId;
    if (!this.socket || roomId === undefined) return;
    this.socket.send(encodeJson({ ...message, roomId }));
  }
}
