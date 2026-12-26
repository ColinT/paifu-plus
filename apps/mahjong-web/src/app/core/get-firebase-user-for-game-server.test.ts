import { describe, expect, it } from 'vitest';
import { getGameServerConnectionErrorMessage } from './get-firebase-user-for-game-server.js';

describe('getGameServerConnectionErrorMessage', () => {
  it('maps expired game-server token errors to session refresh guidance', () => {
    expect(getGameServerConnectionErrorMessage(new Error('Invalid or expired ID token'))).toBe(
      'Your sign-in session expired. Sign in again from the login page, then retry.',
    );
  });

  it('maps websocket connectivity failures to game-server reachability guidance', () => {
    expect(getGameServerConnectionErrorMessage(new Error('WebSocket failed'))).toBe(
      'Could not reach the game server. Confirm it is running and gameServerUrl is configured.',
    );
  });
});
