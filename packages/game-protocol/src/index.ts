/**
 * Shared WebSocket contract between mahjong-web and game-server.
 */

export {
  ClientMessageType,
  ServerMessageType,
  type ClientMessage,
  type AuthenticateClientMessage,
  type CancelReadyClientMessage,
  type CreateRoomClientMessage,
  type AuthenticatedServerMessage,
  type HelloServerMessage,
  type JoinRoomClientMessage,
  type LeaveRoomClientMessage,
  type SetReadyClientMessage,
  type PingClientMessage,
  type PongServerMessage,
  type RoomSeatState,
  type RoomStateServerMessage,
  type ActionRejectedServerMessage,
  type ProtocolErrorServerMessage,
  type ServerMessage,
} from './message-types.js';

export { ProtocolErrorCode } from './protocol-error-code.js';

export { encodeJson } from './encode-json.js';

export { parseClientMessage } from './parse-client-message.js';
export { parseServerMessage } from './parse-server-message.js';
export {
  parseRoomSeatState,
  type EmptyRoomSeatState,
  type OccupiedRoomSeatState,
} from './parse-room-seat-state.js';

export { parseClientMessage as getClientMessage } from './parse-client-message.js';
export { parseServerMessage as getServerMessage } from './parse-server-message.js';
