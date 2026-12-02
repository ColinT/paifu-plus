export enum ClientMessageType {
  Ping = 'ping',
  JoinRoom = 'join_room',
}

export enum ServerMessageType {
  Pong = 'pong',
  Hello = 'hello',
  RoomState = 'room_state',
}

/** JSON on the wire from client → game-server. */
export type PingClientMessageWire = { readonly type: ClientMessageType.Ping };

export type JoinRoomClientMessageWire = {
  readonly type: ClientMessageType.JoinRoom;
  readonly roomId: string;
  readonly rulesetId: string;
};

export type ClientMessage = PingClientMessageWire | JoinRoomClientMessageWire;

/** JSON on the wire from game-server → client. */
export type PongServerMessageWire = { readonly type: ServerMessageType.Pong };

export type HelloServerMessageWire = {
  readonly type: ServerMessageType.Hello;
  readonly service: string;
};

export type RoomStateServerMessageWire = {
  readonly type: ServerMessageType.RoomState;
  readonly roomId: string;
  readonly revision: number;
};

export type ServerMessage =
  PongServerMessageWire | HelloServerMessageWire | RoomStateServerMessageWire;
