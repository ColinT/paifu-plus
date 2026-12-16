import { Entity, type Texture, Vec3 } from 'playcanvas';
import { ConcealedTileVisibility, OriginalSeat, type TileId } from '@paifu/game-protocol';
import { getNormalHandSizeForRulesetId } from '@paifu/rulesets';
import {
  createSeatHandTile3D,
  setSeatHandTileTopFaceHidden,
  setSeatHandTileTopFaceTexture,
  type SharedSeatHandTileMeshes,
} from './create-hand-tile-3d.js';
import {
  setSeatHandTileBodyMaterials,
  type SeatHandTileBodyMaterials,
} from './discard-pond-tile-body-materials.js';
import { createOpponentSeatHandTedashiGapAnimations } from './create-opponent-seat-hand-tedashi-gap-animations.js';
import type { OpponentDiscardFlyIn } from './opponent-discard-fly-in.js';
import {
  getOpponentSeatHandLayoutSlotIndexForTedashiHold,
  getOpponentSeatHandSnapshotLayout,
  OpponentTedashiGapPhase,
  SeatHandLayoutKind,
  type OpponentSeatHandSnapshotLayout,
  type SeatHandLayoutPlacement,
} from './opponent-seat-hand-tedashi-gap-layout.js';
import { OpponentTedashiGapPhaseChangeKind } from './opponent-tedashi-gap-phase-change.js';
import type { Subscription } from 'rxjs';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  getSeatHandTileLocalEulerAnglesForSeat,
  getSeatHandTileLocalPosition,
} from './seat-hand-placement.js';
import { getCompassSeatWorldPosition } from './table-world-layout.js';
import type { TableSeatConcealedSlot } from './table-seat-concealed-slot.js';
import type { TableSeatView } from './table-view-model.js';
import type { PlayCanvasApplicationUpdateObservable } from './playcanvas-application-update-observable.js';
import type { TileMoveAnimator } from './tile-move-animator.js';
import { getWallTileLocalPosition, WallTileLayer } from './wall-placement.js';

export type { OpponentDiscardFlyIn } from './opponent-discard-fly-in.js';

/** Drawn tiles fly in from the near wall stack over this long, instead of snapping in. */
const DRAWN_TILE_FLY_IN_DURATION_SECONDS = 0.45;
/** Draws come from the seat's own closest wall stack (stack 0, top layer). */
const DRAW_SOURCE_WALL_STACK_INDEX = 0;

type SeatHandPreviousSnapshot = {
  concealedCount: number;
  discardCount: number;
};

type SeatHandPoolSlot = {
  readonly originalSeat: OriginalSeat;
  readonly slotIndex: number;
  readonly entity: Entity;
  readonly topFaceEntity: Entity;
  readonly bodyMaterials: SeatHandTileBodyMaterials;
  tileId: TileId | undefined;
  isHidden: boolean;
};

export type TableSeatHandsSetup = {
  readonly setSeatHands: (
    seats: readonly TableSeatView[],
    rulesetId: string,
    opponentTedashiAnimationSeed: string,
  ) => readonly OpponentDiscardFlyIn[];
  readonly destroy: () => void;
};

export function createTableSeatHands(
  applicationUpdate: PlayCanvasApplicationUpdateObservable,
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (originalSeat: OriginalSeat) => Entity,
  sharedHandMeshes: SharedSeatHandTileMeshes,
  tileMoveAnimator: TileMoveAnimator,
): TableSeatHandsSetup {
  const pool: SeatHandPoolSlot[] = [];
  const previousBySeat = new Map<OriginalSeat, SeatHandPreviousSnapshot>();

  function ensurePoolSlot(originalSeat: OriginalSeat, slotIndex: number): SeatHandPoolSlot {
    const existing = pool.find(
      (slot) => slot.originalSeat === originalSeat && slot.slotIndex === slotIndex,
    );
    if (existing !== undefined) {
      return existing;
    }
    const build = createSeatHandTile3D(sharedHandMeshes);
    build.root.enabled = false;
    build.root.name = `seat-hand-${originalSeat}-${slotIndex}`;
    getSeatAnchor(originalSeat).addChild(build.root);
    setSeatHandTileBodyMaterials(build.bodyMaterials);
    const poolSlot: SeatHandPoolSlot = {
      originalSeat,
      slotIndex,
      entity: build.root,
      topFaceEntity: build.topFaceEntity,
      bodyMaterials: build.bodyMaterials,
      tileId: undefined,
      isHidden: true,
    };
    pool.push(poolSlot);
    return poolSlot;
  }

  function setHiddenFace(poolSlot: SeatHandPoolSlot): void {
    setSeatHandTileTopFaceHidden(poolSlot.topFaceEntity, sharedHandMeshes);
  }

  function setSlotTexture(poolSlot: SeatHandPoolSlot, texture: Texture): void {
    setSeatHandTileTopFaceTexture(poolSlot.topFaceEntity, sharedHandMeshes, texture);
  }

  /** All tile textures are preloaded before any view model is applied — see createTableScene. */
  function syncSlotTexture(poolSlot: SeatHandPoolSlot): void {
    if (poolSlot.isHidden) {
      setHiddenFace(poolSlot);
      return;
    }
    const tileId = poolSlot.tileId;
    if (tileId === undefined) {
      return;
    }
    setSlotTexture(poolSlot, tileTextureCache.getLoadedHandSprite(tileId));
  }

  function getHandTileLocalPosition(
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    concealedTileIndex: number,
    layout: SeatHandLayoutPlacement,
    isTsumoLayout: boolean,
    normalHandSize: number,
  ): Vec3 {
    let layoutSlotCount: number;
    let layoutSlotIndex: number;
    switch (layout.kind) {
      case SeatHandLayoutKind.Normal:
        layoutSlotCount = layout.concealedTileCount;
        layoutSlotIndex = concealedTileIndex;
        break;
      case SeatHandLayoutKind.TedashiHold:
        layoutSlotCount = layout.gapAnimation.displaySlotCount;
        layoutSlotIndex = getOpponentSeatHandLayoutSlotIndexForTedashiHold(
          concealedTileIndex,
          layout.gapAnimation,
        );
        break;
    }
    return getSeatHandTileLocalPosition(
      seatPosition,
      originalSeat,
      layoutSlotIndex,
      layoutSlotCount,
      isTsumoLayout,
      normalHandSize,
    );
  }

  function getHandTileLocalPositionForNormalLayout(
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    concealedTileIndex: number,
    concealedTileCount: number,
    isTsumoLayout: boolean,
    normalHandSize: number,
  ): Vec3 {
    return getHandTileLocalPosition(
      originalSeat,
      seatPosition,
      concealedTileIndex,
      { kind: SeatHandLayoutKind.Normal, concealedTileCount },
      isTsumoLayout,
      normalHandSize,
    );
  }

  function setHandTransform(
    poolSlot: SeatHandPoolSlot,
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    concealedTileIndex: number,
    layout: SeatHandLayoutPlacement,
    isTsumoLayout: boolean,
    normalHandSize: number,
  ): void {
    poolSlot.entity.setLocalPosition(
      getHandTileLocalPosition(
        originalSeat,
        seatPosition,
        concealedTileIndex,
        layout,
        isTsumoLayout,
        normalHandSize,
      ),
    );
    const euler = getSeatHandTileLocalEulerAnglesForSeat(seatPosition, originalSeat);
    poolSlot.entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
  }

  function setConcealedSlotToPoolSlot(
    poolSlot: SeatHandPoolSlot,
    concealedSlot: TableSeatConcealedSlot,
  ): void {
    switch (concealedSlot.kind) {
      case ConcealedTileVisibility.Hidden:
        poolSlot.isHidden = true;
        poolSlot.tileId = undefined;
        break;
      case ConcealedTileVisibility.Shown:
        poolSlot.isHidden = false;
        poolSlot.tileId = concealedSlot.tileId;
        break;
    }
  }

  function disableAllHandPoolSlotsForSeat(originalSeat: OriginalSeat): void {
    for (const poolSlot of pool) {
      if (poolSlot.originalSeat === originalSeat) {
        poolSlot.entity.enabled = false;
        poolSlot.tileId = undefined;
        poolSlot.isHidden = true;
      }
    }
  }

  function disableHandPoolSlotsPastConcealedCount(
    originalSeat: OriginalSeat,
    concealedTileCount: number,
  ): void {
    for (const poolSlot of pool) {
      if (poolSlot.originalSeat === originalSeat && poolSlot.slotIndex >= concealedTileCount) {
        poolSlot.entity.enabled = false;
        poolSlot.tileId = undefined;
        poolSlot.isHidden = true;
      }
    }
  }

  const tedashiGapAnimations = createOpponentSeatHandTedashiGapAnimations({
    applicationUpdate,
    tileMoveAnimator,
    getDiscardFlyFromLocalPosition: (
      originalSeat,
      seatPosition,
      layoutSlotIndex,
      layoutSlotCount,
      isTsumoLayout,
      normalHandSize,
    ) =>
      getSeatHandTileLocalPosition(
        seatPosition,
        originalSeat,
        layoutSlotIndex,
        layoutSlotCount,
        isTsumoLayout,
        normalHandSize,
      ),
    getHandTileLocalPositionForNormalLayout,
    getPoolSlotEntity: (originalSeat, slotIndex) =>
      ensurePoolSlot(originalSeat, slotIndex).entity,
  });

  let lastNormalHandSize: number | null = null;
  const lastOpponentSeatByOriginal = new Map<OriginalSeat, TableSeatView>();
  const opponentSeatsInGapCollapse = new Set<OriginalSeat>();

  function getOpenMeldTileCountForSeat(seat: TableSeatView): number {
    return seat.openMelds.reduce((totalTileCount, meld) => totalTileCount + meld.tiles.length, 0);
  }

  function getSnapshotLayoutForOpponentSeat(
    seat: TableSeatView,
    normalHandSize: number,
  ): OpponentSeatHandSnapshotLayout {
    const originalSeat = seat.originalSeat;
    return getOpponentSeatHandSnapshotLayout({
      gapAnimation: tedashiGapAnimations.getGapAnimation(originalSeat),
      isGapCollapseInProgress: opponentSeatsInGapCollapse.has(originalSeat),
      concealedTileCount: seat.concealedHand.length,
      openMeldTileCount: getOpenMeldTileCountForSeat(seat),
      normalHandSize,
      isAwaitingDiscardAfterCall: seat.isAwaitingDiscardAfterCall,
    });
  }

  function applyOpponentSeatHandTransforms(seat: TableSeatView, normalHandSize: number): void {
    const originalSeat = seat.originalSeat;
    const snapshotLayout = getSnapshotLayoutForOpponentSeat(seat, normalHandSize);
    if (snapshotLayout.isGapCollapseInProgress) {
      return;
    }
    const seatPosition = getCompassSeatWorldPosition(originalSeat);
    const { placement, isTsumoLayoutForPlacement } = snapshotLayout;
    seat.concealedHand.forEach((_concealedSlot, concealedTileIndex) => {
      const poolSlot = ensurePoolSlot(originalSeat, concealedTileIndex);
      if (!poolSlot.entity.enabled) {
        return;
      }
      setHandTransform(
        poolSlot,
        originalSeat,
        seatPosition,
        concealedTileIndex,
        placement,
        isTsumoLayoutForPlacement,
        normalHandSize,
      );
    });
  }

  function syncOpponentConcealedHandTiles(options: {
    readonly seat: TableSeatView;
    readonly seatPosition: Vec3;
    readonly normalHandSize: number;
    readonly snapshotLayout: OpponentSeatHandSnapshotLayout;
  }): void {
    const originalSeat = options.seat.originalSeat;
    const { placement, isTsumoLayoutForPlacement, isGapCollapseInProgress } = options.snapshotLayout;

    options.seat.concealedHand.forEach((concealedSlot, concealedTileIndex) => {
      const poolSlot = ensurePoolSlot(originalSeat, concealedTileIndex);
      const wasAlreadyInHand = poolSlot.entity.enabled;
      setConcealedSlotToPoolSlot(poolSlot, concealedSlot);
      poolSlot.entity.enabled = true;
      if (!isGapCollapseInProgress) {
        setHandTransform(
          poolSlot,
          originalSeat,
          options.seatPosition,
          concealedTileIndex,
          placement,
          isTsumoLayoutForPlacement,
          options.normalHandSize,
        );
      }
      syncSlotTexture(poolSlot);
      if (!wasAlreadyInHand && placement.kind === SeatHandLayoutKind.Normal) {
        const drawFromLocalPosition = getWallTileLocalPosition(
          options.seatPosition,
          DRAW_SOURCE_WALL_STACK_INDEX,
          WallTileLayer.Top,
        );
        tileMoveAnimator.animateEntityIn(
          poolSlot.entity,
          drawFromLocalPosition,
          DRAWN_TILE_FLY_IN_DURATION_SECONDS,
        );
      }
    });
  }

  const gapPhaseSubscription: Subscription = tedashiGapAnimations.gapPhaseChanges$.subscribe(
    (change) => {
      switch (change.kind) {
        case OpponentTedashiGapPhaseChangeKind.Phase:
          if (change.phase === OpponentTedashiGapPhase.Collapse) {
            opponentSeatsInGapCollapse.add(change.originalSeat);
            return;
          }
          if (change.phase === OpponentTedashiGapPhase.Hold) {
            opponentSeatsInGapCollapse.delete(change.originalSeat);
            const holdSeat = lastOpponentSeatByOriginal.get(change.originalSeat);
            if (holdSeat !== undefined && lastNormalHandSize !== null) {
              applyOpponentSeatHandTransforms(holdSeat, lastNormalHandSize);
            }
          }
          return;
        case OpponentTedashiGapPhaseChangeKind.Cleared: {
          opponentSeatsInGapCollapse.delete(change.originalSeat);
          const clearedSeat = lastOpponentSeatByOriginal.get(change.originalSeat);
          if (clearedSeat !== undefined && lastNormalHandSize !== null) {
            applyOpponentSeatHandTransforms(clearedSeat, lastNormalHandSize);
          }
          return;
        }
        default: {
          const exhaustive: never = change;
          return exhaustive;
        }
      }
    },
  );

  function setSeatHands(
    seats: readonly TableSeatView[],
    rulesetId: string,
    opponentTedashiAnimationSeed: string,
  ): readonly OpponentDiscardFlyIn[] {
    tedashiGapAnimations.setSeatsForGapAnimation(seats);
    const normalHandSize = getNormalHandSizeForRulesetId(rulesetId);
    lastNormalHandSize = normalHandSize;
    const opponentDiscardFlyIns: OpponentDiscardFlyIn[] = [];

    seats.forEach((seat) => {
      const originalSeat = seat.originalSeat;
      if (!seat.isOccupied || seat.isSelfSeat) {
        disableAllHandPoolSlotsForSeat(originalSeat);
        previousBySeat.delete(originalSeat);
        lastOpponentSeatByOriginal.delete(originalSeat);
        opponentSeatsInGapCollapse.delete(originalSeat);
        tedashiGapAnimations.clearSeat(originalSeat);
        return;
      }

      if (!seat.isSelfSeat) {
        lastOpponentSeatByOriginal.set(originalSeat, seat);
      }

      const concealedTileCount = seat.concealedHand.length;
      const discardCount = seat.discards.length;
      const previous = previousBySeat.get(originalSeat) ?? {
        concealedCount: concealedTileCount,
        discardCount,
      };
      const openMeldTileCount = getOpenMeldTileCountForSeat(seat);
      const seatPosition = getCompassSeatWorldPosition(originalSeat);

      const discardFlyIn = tedashiGapAnimations.tryCreateDiscardFlyInOnOpponentDiscard({
        seat,
        previous,
        normalHandSize,
        openMeldTileCount,
        opponentTedashiAnimationSeed,
      });
      if (discardFlyIn !== undefined) {
        opponentDiscardFlyIns.push(discardFlyIn);
      }

      const snapshotLayout = getSnapshotLayoutForOpponentSeat(seat, normalHandSize);

      syncOpponentConcealedHandTiles({
        seat,
        seatPosition,
        normalHandSize,
        snapshotLayout,
      });
      disableHandPoolSlotsPastConcealedCount(originalSeat, concealedTileCount);

      previousBySeat.set(originalSeat, { concealedCount: concealedTileCount, discardCount });
    });

    return opponentDiscardFlyIns;
  }

  return {
    setSeatHands,
    destroy: () => {
      gapPhaseSubscription.unsubscribe();
      tedashiGapAnimations.destroy();
    },
  };
}
