/**
 * Client ↔ game-server messages. Expand as the authoritative server grows.
 */

export type ClientMessage =
  | { type: 'ping' }
  | { type: 'join_room'; roomId: string; rulesetId: string };

export type ServerMessage =
  | { type: 'pong' }
  | { type: 'hello'; service: string }
  | { type: 'room_state'; roomId: string; revision: number };