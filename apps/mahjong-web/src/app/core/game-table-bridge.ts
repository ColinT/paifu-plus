import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  createTableScene,
  TableHandEndOverlayKind,
  type TableSceneHandle,
} from '@paifu/playcanvas-table';
import {
  GameActionKind,
  KyokuTurnPhase,
  MatchGamePhase,
  MatchSnapshotHandKind,
  type GameAction,
  type MatchSnapshotHandShown,
  type TileId,
} from '@paifu/game-protocol';
import { buildTableActionViewModel } from './build-table-action-view-model.js';
import { buildTableHandEndOverlayViewModel } from './build-table-hand-end-overlay-view-model.js';
import { buildTableViewModel } from './build-table-view-model.js';
import { HandViewKind, RoomLinkKind, type RoomLinkState } from './game-room-link-state.js';
import { GameRoomSessionService } from './game-room-session.service.js';
import {
  createHiddenHandEndOverlayPagination,
  getHandEndOverlayUserPaginationAfterAdvance,
  type HandEndOverlayPaginationState,
} from './hand-end-overlay-pagination.js';
import { getHandEndOverlaySessionIdentity } from './hand-end-overlay-session-identity.js';

/** Mounts PlayCanvas once and mirrors {@link GameRoomSessionService} snapshots into the 3D table. */
@Injectable()
export class GameTableBridge {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly room = inject(GameRoomSessionService);
  private scene: TableSceneHandle | null = null;
  private uiActions: readonly GameAction[] = [];
  private readonly handEndOverlayUserPagination = signal<HandEndOverlayPaginationState>(
    createHiddenHandEndOverlayPagination(),
  );

  mountTableCanvas(canvas: HTMLCanvasElement): void {
    this.scene?.destroy();
    this.scene = createTableScene({
      canvas,
      tileAssetBaseUrl: '/tiles',
      onDiscardTile: (tileId: TileId) => {
        this.room.discardTile(tileId);
      },
      overlayHandlers: {
        onRiichiToggle: () => {
          this.room.setRiichiArmed(!this.room.isRiichiArmed());
          this.pushRoomLink(this.room.roomLink());
        },
        onActionWireIndex: (wireIndex: number) => {
          const action = this.uiActions[wireIndex];
          if (action === undefined) {
            return;
          }
          this.room.submitGameAction(action);
        },
        onHandEndAdvance: () => {
          this.advanceHandEndOverlay();
        },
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

    const matchHand = this.getShownMatchHand(link);
    const actionBuild = buildTableActionViewModel({
      matchHand,
      isRiichiArmed: this.room.isRiichiArmed(),
    });
    this.uiActions = actionBuild.uiActions;

    scene.setOverlayViewModel({
      actions: actionBuild.viewModel,
      handEnd: buildTableHandEndOverlayViewModel({
        roomLink: link,
        userPagination: this.handEndOverlayUserPagination(),
      }),
    });

    if (link.kind !== RoomLinkKind.Linked || link.hand.kind !== HandViewKind.Shown) {
      return;
    }
    const tableViewModel = buildTableViewModel(link.hand.snapshot, this.room.isRiichiArmed());
    if (tableViewModel === null) {
      return;
    }
    scene.setViewModel(tableViewModel);

    if (link.room.gamePhase === MatchGamePhase.Waiting && link.room.roomId.length > 0) {
      void this.router.navigate(['/room', link.room.roomId]);
    }
  }

  private getShownMatchHand(link: RoomLinkState): MatchSnapshotHandShown | undefined {
    if (link.kind !== RoomLinkKind.Linked || link.hand.kind !== HandViewKind.Shown) {
      return undefined;
    }
    const matchHand = link.hand.snapshot.hand;
    return matchHand.kind === MatchSnapshotHandKind.Shown ? matchHand : undefined;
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

  private advanceHandEndOverlay(): void {
    const link = this.room.roomLink();
    const matchHand = this.getShownMatchHand(link);
    if (matchHand === undefined || matchHand.kyoku.phase !== KyokuTurnPhase.Ended) {
      return;
    }
    const overlay = buildTableHandEndOverlayViewModel({
      roomLink: link,
      userPagination: this.handEndOverlayUserPagination(),
    });
    if (overlay.kind !== TableHandEndOverlayKind.Shown || !overlay.isAdvanceButtonShown) {
      return;
    }
    if (overlay.advanceButtonLabel === 'Next') {
      const handEnd = matchHand.kyoku.handEnd;
      const sessionIdentity = getHandEndOverlaySessionIdentity(handEnd);
      this.handEndOverlayUserPagination.set(
        getHandEndOverlayUserPaginationAfterAdvance(
          sessionIdentity,
          this.handEndOverlayUserPagination(),
        ),
      );
      this.pushRoomLink(link);
      return;
    }
    this.room.dismissHandEnd();
  }
}
