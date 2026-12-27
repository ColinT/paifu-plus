export type LobbyRoomOk = { readonly ok: true };

import { getSentenceCaseUserMessage } from '@paifu/game-protocol';

export type LobbyRoomFail = { readonly ok: false; readonly message: string };

export type LobbyRoomResult = LobbyRoomOk | LobbyRoomFail;

export type KickPlayerOk = { readonly ok: true; readonly kickedConnectionId: string };

export type KickPlayerResult = KickPlayerOk | LobbyRoomFail;

export type LeaveLobbyOk = { readonly ok: true; readonly isRoomEmpty: boolean };

export type LeaveLobbyResult = LeaveLobbyOk | LobbyRoomFail;

export function createLobbyRoomOk(): LobbyRoomOk {
  return { ok: true };
}

export function createLobbyRoomFail(message: string): LobbyRoomFail {
  return { ok: false, message: getSentenceCaseUserMessage(message) };
}

export function createKickPlayerOk(kickedConnectionId: string): KickPlayerOk {
  return { ok: true, kickedConnectionId };
}

export function createLeaveLobbyOk(isRoomEmpty: boolean): LeaveLobbyOk {
  return { ok: true, isRoomEmpty };
}
