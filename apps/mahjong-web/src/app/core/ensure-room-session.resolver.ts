import { inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';
import { GameRoomSessionService } from './game-room-session.service';

/** Join `roomId` from the URL when there is no live session (bookmark / refresh). */
export const ensureRoomSessionResolver: ResolveFn<void> = async (route) => {
  const roomId = route.paramMap.get('roomId');
  if (!roomId) {
    throw new Error('Missing room id');
  }
  const room = inject(GameRoomSessionService);
  await room.ensureInRoom(roomId);
};
