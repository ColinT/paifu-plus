import { DestroyRef, Injectable, inject } from '@angular/core';
import {
  createTableScene,
  type TableSceneHandDebugOptions,
  type TableSceneHandLayoutDebug,
  type TableSceneHandle,
} from '@paifu/playcanvas-table';
import type { TileId } from '@paifu/game-protocol';
import { HandViewKind, RoomLinkKind, type RoomLinkState } from './game-room-link-state.js';
import { buildTableViewModel } from './build-table-view-model.js';
import { GameRoomSessionService } from './game-room-session.service.js';

export type TableBridgeDebugState = {
  readonly isSceneMounted: boolean;
  readonly handTileCount: number;
  readonly snapshotRevision: number | null;
};

/** Mounts PlayCanvas once and mirrors {@link GameRoomSessionService} snapshots into the 3D table. */
@Injectable()
export class GameTableBridge {
  private readonly destroyRef = inject(DestroyRef);
  private readonly room = inject(GameRoomSessionService);
  private scene: TableSceneHandle | null = null;
  private lastHandTileCount = 0;
  private lastSnapshotRevision: number | null = null;

  mountTableCanvas(canvas: HTMLCanvasElement): void {
    if (this.scene !== null) {
      return;
    }
    this.scene = createTableScene({
      canvas,
      tileAssetBaseUrl: '/tiles',
      onDiscardTile: (tileId: TileId) => {
        this.room.discardTile(tileId);
      },
    });
    this.publishDebugState();
    this.destroyRef.onDestroy(() => {
      this.scene?.destroy();
      this.scene = null;
      this.publishDebugState();
    });
    this.pushRoomLink(this.room.roomLink());
  }

  pushRoomLink(link: RoomLinkState): void {
    const scene = this.scene;
    if (scene === null) {
      return;
    }
    if (link.kind !== RoomLinkKind.Linked || link.hand.kind !== HandViewKind.Shown) {
      return;
    }
    const viewModel = buildTableViewModel(link.hand.snapshot);
    if (viewModel === null) {
      return;
    }
    this.lastHandTileCount = viewModel.handTiles.length;
    this.lastSnapshotRevision = viewModel.revision;
    scene.setViewModel(viewModel);
    this.publishDebugState();
  }

  getDebugState(): TableBridgeDebugState {
    return {
      isSceneMounted: this.scene !== null,
      handTileCount: this.lastHandTileCount,
      snapshotRevision: this.lastSnapshotRevision,
    };
  }

  getHandLayoutDebug(): TableSceneHandLayoutDebug {
    return (
      this.scene?.getHandLayoutDebug() ?? {
        hoveredHandTileIndex: undefined,
        slots: [],
      }
    );
  }

  setHandDebugOptions(options: TableSceneHandDebugOptions): void {
    this.scene?.setHandDebugOptions(options);
  }

  private publishDebugState(): void {
    globalThis.paifuTableDebug = {
      getDebugState: () => this.getDebugState(),
      getRoomLink: () => this.room.roomLink(),
      getHandLayoutDebug: () => this.getHandLayoutDebug(),
      setHandDebugOptions: (options) => this.setHandDebugOptions(options),
    };
  }
}
