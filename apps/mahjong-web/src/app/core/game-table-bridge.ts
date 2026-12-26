import { DestroyRef, Injectable, inject } from '@angular/core';
import { createTableScene, type TableSceneHandle } from '@paifu/playcanvas-table';
import {
  GameActionKind,
  KyokuTurnPhase,
  MatchSnapshotHandKind,
  type MatchSnapshotHandShown,
  type TileId,
} from '@paifu/game-protocol';
import { buildTableViewModel } from './build-table-view-model.js';
import { HandViewKind, RoomLinkKind, type RoomLinkState } from './game-room-link-state.js';
import { GameRoomSessionService } from './game-room-session.service.js';

/** Mounts PlayCanvas once and mirrors {@link GameRoomSessionService} snapshots into the 3D table. */
@Injectable()
export class GameTableBridge {
  private readonly destroyRef = inject(DestroyRef);
  private readonly room = inject(GameRoomSessionService);
  private scene: TableSceneHandle | null = null;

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

    this.disarmRiichiWhenNotOffered(link);

    if (link.kind !== RoomLinkKind.Linked || link.hand.kind !== HandViewKind.Shown) {
      return;
    }
    const tableViewModel = buildTableViewModel(link.hand.snapshot, this.room.isRiichiArmed());
    if (tableViewModel === null) {
      return;
    }
    scene.setViewModel(tableViewModel);
  }

  private disarmRiichiWhenNotOffered(link: RoomLinkState): void {
    const matchHand = this.getShownMatchHand(link);
    if (
      matchHand === undefined ||
      !matchHand.legalActions.some((action) => action.kind === GameActionKind.Riichi)
    ) {
      this.room.setRiichiArmed(false);
    }
  }

  private getShownMatchHand(link: RoomLinkState): MatchSnapshotHandShown | undefined {
    if (link.kind !== RoomLinkKind.Linked || link.hand.kind !== HandViewKind.Shown) {
      return undefined;
    }
    const matchHand = link.hand.snapshot.hand;
    return matchHand.kind === MatchSnapshotHandKind.Shown ? matchHand : undefined;
  }
}
