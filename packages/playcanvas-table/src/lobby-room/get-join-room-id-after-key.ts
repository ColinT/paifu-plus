const LOBBY_ROOM_ID_MAX_LENGTH = 5;

export function getJoinRoomIdAfterDigit(currentJoinRoomId: string, digit: string): string {
  if (currentJoinRoomId.length >= LOBBY_ROOM_ID_MAX_LENGTH) {
    return currentJoinRoomId;
  }
  if (digit.length !== 1 || digit < '0' || digit > '9') {
    return currentJoinRoomId;
  }
  return currentJoinRoomId + digit;
}

export function getJoinRoomIdAfterBackspace(currentJoinRoomId: string): string {
  if (currentJoinRoomId.length === 0) {
    return currentJoinRoomId;
  }
  return currentJoinRoomId.slice(0, -1);
}

export function getJoinRoomIdAfterClear(): string {
  return '';
}
