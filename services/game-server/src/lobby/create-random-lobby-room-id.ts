import { randomInt } from 'node:crypto';

/** Inclusive `00000`–`99999` string ids for in-memory lobby rooms. */
export function createRandomLobbyRoomId(): string {
  return randomInt(0, 100_000).toString().padStart(5, '0');
}
