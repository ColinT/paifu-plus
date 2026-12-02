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
