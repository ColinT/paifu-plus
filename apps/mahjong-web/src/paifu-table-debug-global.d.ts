import type { RoomLinkState } from './app/core/game-room-link-state.js';
import type { TableBridgeDebugState } from './app/core/game-table-bridge.js';

declare global {
  // eslint-disable-next-line no-var
  var paifuTableDebug:
    | {
        readonly getDebugState: () => TableBridgeDebugState;
        readonly getRoomLink: () => RoomLinkState;
      }
    | undefined;
}

export {};
