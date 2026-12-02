/**
 * Shared WebSocket contract between mahjong-web and game-server.
 * Wire `type` values are the enum members; both sides import these instead of
 * repeating string literals.
 */

export enum ClientMessageType {
  Ping = 'ping',
  JoinRoom = 'join_room',
}

export enum ServerMessageType {
  Pong = 'pong',
  Hello = 'hello',
  RoomState = 'room_state',
}

export type ClientMessage =
  | { type: ClientMessageType.Ping }
  | { type: ClientMessageType.JoinRoom; roomId: string; rulesetId: string };

export type ServerMessage =
  | { type: ServerMessageType.Pong }
  | { type: ServerMessageType.Hello; service: string }
  | { type: ServerMessageType.RoomState; roomId: string; revision: number };

export function getEncodedMessage(message: ClientMessage | ServerMessage): string {
  return JSON.stringify(message);
}

export function getClientMessage(raw: unknown): ClientMessage | undefined {
  if (!isRecord(raw) || typeof raw['type'] !== 'string') {
    return undefined;
  }
  switch (raw['type']) {
    case ClientMessageType.Ping:
      return { type: ClientMessageType.Ping };
    case ClientMessageType.JoinRoom: {
      const roomId = raw['roomId'];
      const rulesetId = raw['rulesetId'];
      if (typeof roomId !== 'string' || typeof rulesetId !== 'string') {
        return undefined;
      }
      return { type: ClientMessageType.JoinRoom, roomId, rulesetId };
    }
    default:
      return undefined;
  }
}

export function getServerMessage(raw: unknown): ServerMessage | undefined {
  if (!isRecord(raw) || typeof raw['type'] !== 'string') {
    return undefined;
  }
  switch (raw['type']) {
    case ServerMessageType.Pong:
      return { type: ServerMessageType.Pong };
    case ServerMessageType.Hello: {
      const service = raw['service'];
      if (typeof service !== 'string') {
        return undefined;
      }
      return { type: ServerMessageType.Hello, service };
    }
    case ServerMessageType.RoomState: {
      const roomId = raw['roomId'];
      const revision = raw['revision'];
      if (typeof roomId !== 'string' || typeof revision !== 'number') {
        return undefined;
      }
      return { type: ServerMessageType.RoomState, roomId, revision };
    }
    default:
      return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
