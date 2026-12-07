export type LobbyRoomOk = { readonly ok: true };

export type LobbyRoomFail = { readonly ok: false; readonly message: string };

export type LobbyRoomResult = LobbyRoomOk | LobbyRoomFail;

export type LeaveLobbyOk = { readonly ok: true; readonly roomEmpty: boolean };

export type LeaveLobbyResult = LeaveLobbyOk | LobbyRoomFail;

export function lobbyRoomOk(): LobbyRoomOk {
  return { ok: true };
}

export function lobbyRoomFail(message: string): LobbyRoomFail {
  return { ok: false, message };
}

export function leaveLobbyOk(roomEmpty: boolean): LeaveLobbyOk {
  return { ok: true, roomEmpty };
}
