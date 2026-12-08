import type { RoomLinkState } from './app/core/game-room-link-state.js';
import type { TableBridgeDebugState } from './app/core/game-table-bridge.js';
import type {
  TableSceneHandDebugOptions,
  TableSceneHandLayoutDebug,
} from '@paifu/playcanvas-table';

declare global {
  // eslint-disable-next-line no-var
  var paifuTableDebug:
    | {
        readonly getDebugState: () => TableBridgeDebugState;
        readonly getRoomLink: () => RoomLinkState;
        readonly getHandLayoutDebug: () => TableSceneHandLayoutDebug;
        readonly setHandDebugOptions: (options: TableSceneHandDebugOptions) => void;
      }
    | undefined;
}

export {};
