import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import {
  createDefaultTableCameraTuning,
  createTableScene,
  type TableCameraTuningValues,
  TableCameraTuningKey,
  type TableSceneHandle,
} from '@paifu/playcanvas-table';
import type { TileId } from '@paifu/game-protocol';
import { HandViewKind, RoomLinkKind, type RoomLinkState } from './game-room-link-state.js';
import { buildTableViewModel } from './build-table-view-model.js';
import { GameRoomSessionService } from './game-room-session.service.js';

/** Mounts PlayCanvas once and mirrors {@link GameRoomSessionService} snapshots into the 3D table. */
@Injectable()
export class GameTableBridge {
  private readonly destroyRef = inject(DestroyRef);
  private readonly room = inject(GameRoomSessionService);
  private scene: TableSceneHandle | null = null;
  readonly tableCameraTuning = signal<TableCameraTuningValues>(createDefaultTableCameraTuning());

  mountTableCanvas(canvas: HTMLCanvasElement): void {
    this.scene?.destroy();
    this.scene = createTableScene({
      canvas,
      tileAssetBaseUrl: '/tiles',
      onDiscardTile: (tileId: TileId) => {
        this.room.discardTile(tileId);
      },
    });
    this.tableCameraTuning.set(this.scene.getTableCameraTuningValues());
    this.destroyRef.onDestroy(() => {
      this.scene?.destroy();
      this.scene = null;
    });
    this.pushRoomLink(this.room.roomLink());
  }

  setTableCameraTuningKey(key: TableCameraTuningKey, value: number): void {
    const scene = this.scene;
    if (scene === null) {
      return;
    }
    const next = scene.setTableCameraTuningValues({ [key]: value });
    this.tableCameraTuning.set(next);
  }

  resetTableCameraTuning(): void {
    const scene = this.scene;
    if (scene === null) {
      return;
    }
    const next = scene.resetTableCameraTuningValues();
    this.tableCameraTuning.set(next);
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
    scene.setViewModel(viewModel);
  }
}
