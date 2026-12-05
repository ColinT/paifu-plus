import type { DiscardSource } from './discard-source.js';
import type { GameActionKind } from './game-action-kind.js';
import type { HandEndKind } from './hand-end-kind.js';
import type { KyokuTurnPhase } from './kyoku-turn-phase.js';
import type { MatchGamePhase } from './match-game-phase.js';
import type { MeldKind } from './meld-kind.js';
import type { ProtocolErrorCode } from './protocol-error-code.js';

export { DiscardSource } from './discard-source.js';
export { GameActionKind } from './game-action-kind.js';
export { MatchGamePhase } from './match-game-phase.js';

export enum ClientMessageType {
  Ping = 'ping',
  JoinRoom = 'join_room',
  GameAction = 'game_action',
}

export enum ServerMessageType {
  Pong = 'pong',
  Hello = 'hello',
  RoomState = 'room_state',
  MatchSnapshot = 'match_snapshot',
  ActionRejected = 'action_rejected',
  ProtocolError = 'protocol_error',
}

/** Player intent on the authoritative match (JSON-friendly). */
export type GameActionWire =
  | { readonly kind: GameActionKind.Discard; readonly tile: number; readonly source: DiscardSource }
  | { readonly kind: GameActionKind.Riichi; readonly tile: number; readonly source: DiscardSource }
  | { readonly kind: GameActionKind.Tsumo }
  | { readonly kind: GameActionKind.Ron }
  | { readonly kind: GameActionKind.Pass }
  | { readonly kind: GameActionKind.Pon }
  | { readonly kind: GameActionKind.Chi; readonly tiles: readonly [number, number] }
  | { readonly kind: GameActionKind.Ankan; readonly tile: number }
  | { readonly kind: GameActionKind.Daiminkan }
  | { readonly kind: GameActionKind.Kakan; readonly tile: number };

export type PlayerPublicWire = {
  readonly seat: number;
  readonly playerId: string;
  readonly displayName: string;
  readonly score: number;
  readonly riichi: boolean;
  readonly melds: readonly {
    readonly kind: MeldKind;
    readonly tiles: readonly number[];
    readonly fromSeat?: number;
  }[];
  readonly discards: readonly { readonly tile: number; readonly tsumogiri: boolean }[];
  readonly concealedCount: number;
};

export type HandEndPublicWire = {
  readonly kind: HandEndKind;
  readonly winner?: number;
  readonly loser?: number;
  readonly winningTile?: number;
  readonly han?: number;
  readonly fu?: number;
  readonly scoreText?: string;
  readonly yaku?: readonly { readonly name: string; readonly han: number }[];
};

export type KyokuPublicWire = {
  readonly round: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly dealerSeat: number;
  readonly doraIndicators: readonly number[];
  readonly phase: KyokuTurnPhase;
  readonly turnSeat: number | null;
  readonly wallRemaining: number;
  readonly lastDiscard: { readonly tile: number; readonly seat: number } | null;
  readonly handEnd: HandEndPublicWire | null;
};

export type MatchSnapshotWire = {
  readonly rulesetId: string;
  readonly revision: number;
  readonly gamePhase: MatchGamePhase;
  readonly seats: readonly (PlayerPublicWire | null)[];
  readonly kyoku: KyokuPublicWire | null;
  readonly selfSeat: number | null;
  readonly concealed: readonly number[] | null;
  readonly legalActions: readonly GameActionWire[];
};

/** JSON on the wire from client → game-server. */
export type PingClientMessageWire = { readonly type: ClientMessageType.Ping };

export type JoinRoomClientMessageWire = {
  readonly type: ClientMessageType.JoinRoom;
  readonly roomId: string;
  readonly rulesetId: string;
  readonly displayName?: string;
};

export type GameActionClientMessageWire = {
  readonly type: ClientMessageType.GameAction;
  readonly roomId: string;
  readonly action: GameActionWire;
};

export type ClientMessage =
  PingClientMessageWire | JoinRoomClientMessageWire | GameActionClientMessageWire;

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

export type MatchSnapshotServerMessageWire = {
  readonly type: ServerMessageType.MatchSnapshot;
  readonly roomId: string;
  readonly snapshot: MatchSnapshotWire;
};

export type ActionRejectedServerMessageWire = {
  readonly type: ServerMessageType.ActionRejected;
  readonly roomId: string;
  readonly reason: string;
};

export type ProtocolErrorServerMessageWire = {
  readonly type: ServerMessageType.ProtocolError;
  readonly code: ProtocolErrorCode;
  readonly message: string;
};

export type ServerMessage =
  | PongServerMessageWire
  | HelloServerMessageWire
  | RoomStateServerMessageWire
  | MatchSnapshotServerMessageWire
  | ActionRejectedServerMessageWire
  | ProtocolErrorServerMessageWire;
