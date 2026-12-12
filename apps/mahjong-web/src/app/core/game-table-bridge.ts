import { DestroyRef, Injectable, inject } from '@angular/core';
import {
  createTableScene,
  type TableSceneHandle,
  type TableViewModel,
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
  private lastTableViewModel: TableViewModel | null = null;

  mountTableCanvas(canvas: HTMLCanvasElement): void {
    this.scene?.destroy();
    this.scene = createTableScene({
      canvas,
      tileAssetBaseUrl: '/tiles',
      onDiscardTile: (tileId: TileId) => {
        this.room.discardTile(tileId);
      },
    });
    this.destroyRef.onDestroy(() => {
      this.scene?.destroy();
      this.scene = null;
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
      this.lastTableViewModel = null;
      return;
    }
    this.lastTableViewModel = viewModel;
    scene.setViewModel(viewModel);
  }

  /** Re-applies the last snapshot after live open-meld layout tuning changes. */
  refreshTableViewModel(): void {
    const scene = this.scene;
    const viewModel = this.lastTableViewModel;
    if (scene === null || viewModel === null) {
      return;
    }
    scene.setViewModel(viewModel);
  }
}
