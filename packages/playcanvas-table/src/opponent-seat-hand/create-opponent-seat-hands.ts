import { Entity, type Texture, Vec3 } from 'playcanvas';
import { ConcealedTileVisibility, OriginalSeat, type TileId } from '@paifu/game-protocol';
import { getNormalHandSizeForRulesetId } from '@paifu/rulesets';
import {
  createSeatHandTile3D,
  setSeatHandTileTopFaceHidden,
  setSeatHandTileTopFaceTexture,
  type SharedSeatHandTileMeshes,
} from '../create-hand-tile-3d.js';
import {
  setSeatHandTileBodyMaterials,
  type SeatHandTileBodyMaterials,
} from '../discard-pond-tile-body-materials.js';
import {
  OpponentDiscardFlyInCreationKind,
  type OpponentDiscardFlyIn,
} from './opponent-discard-fly-in.js';
import {
  getOpponentSeatHandLayoutSlotIndexForTedashiHold,
  getOpponentSeatHandSnapshotLayout,
  SeatHandLayoutKind,
  type OpponentSeatHandSnapshotLayout,
  type SeatHandLayoutPlacement,
} from './opponent-seat-hand-layout.js';
import type { AnimationClock } from '../animation-clock.js';
import { createOpponentTedashiGapAnimations } from './opponent-tedashi-gap-animations.js';
import type { PaifuTileTextureCache } from '../paifu-tile-texture-cache.js';
import {
  getSeatHandTileLocalEulerAnglesForSeat,
  getSeatHandTileLocalPosition,
} from '../seat-hand-placement.js';
import { getCompassSeatWorldPosition } from '../table-world-layout.js';
import type { TableSeatConcealedSlot } from '../table-seat-concealed-slot.js';
import type { TableSeatView } from '../table-view-model.js';
import type { TileMoveAnimator } from '../tile-move-animator.js';
import {
  createFallbackOpponentDrawFlyInWallOrigin,
  OpponentDrawFlyInWallOriginKind,
  type OpponentDrawFlyInWallOrigin,
} from '../opponent-draw-fly-in-wall-origin.js';
import {
  getWallDrawFlyInFromLocalPositionInSeatAnchor,
  getWallTileLocalPosition,
  WallTileLayer,
} from '../wall-placement.js';

/** Drawn tiles fly in from the near wall stack over this long, instead of snapping in. */
const DRAWN_TILE_FLY_IN_DURATION_SECONDS = 0.45;
/** Fallback draw origin when the previous snapshot has no wall diff (stack 0 top on the drawing seat wall). */
const DRAW_SOURCE_WALL_STACK_INDEX = 0;

export type SetSeatHandsOptions = {
  readonly opponentDrawFlyInWallOrigin: OpponentDrawFlyInWallOrigin;
};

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

export type OpponentSeatHandsSetup = {
  readonly setSeatHands: (
    seats: readonly TableSeatView[],
    rulesetId: string,
    opponentTedashiAnimationSeed: string,
    options?: SetSeatHandsOptions,
  ) => readonly OpponentDiscardFlyIn[];
  readonly destroy: () => void;
};

/**
 * Opponent concealed tiles on the compass (self hand uses screen UI).
 * Snapshot sync, 3D pool, tedashi gap animations, and phase-driven layout live here.
 */
export function createOpponentSeatHands(
  animationClock: AnimationClock,
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (originalSeat: OriginalSeat) => Entity,
  sharedHandMeshes: SharedSeatHandTileMeshes,
  tileMoveAnimator: TileMoveAnimator,
): OpponentSeatHandsSetup {
  const pool: SeatHandPoolSlot[] = [];
  const previousBySeat = new Map<OriginalSeat, SeatHandPreviousSnapshot>();
  const lastOpponentSeatByOriginal = new Map<OriginalSeat, TableSeatView>();
  let lastNormalHandSize: number | null = null;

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

  function refreshOpponentSeatHandTransformsForSeat(originalSeat: OriginalSeat): void {
    const seat = lastOpponentSeatByOriginal.get(originalSeat);
    if (seat === undefined || lastNormalHandSize === null) {
      return;
    }
    const normalHandSize = lastNormalHandSize;
    const nowSeconds = animationClock.getAnimationNowSeconds();
    const snapshotLayout = getSnapshotLayoutForOpponentSeat(seat, normalHandSize, nowSeconds);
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

  const tedashiGapAnimations = createOpponentTedashiGapAnimations({
    animationClock,
    tileMoveAnimator,
    onTedashiGapCleared: (originalSeat) => {
      refreshOpponentSeatHandTransformsForSeat(originalSeat);
    },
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
    getPoolSlotEntity: (originalSeat, slotIndex) => ensurePoolSlot(originalSeat, slotIndex).entity,
  });

  function getOpenMeldTileCountForSeat(seat: TableSeatView): number {
    return seat.openMelds.reduce((totalTileCount, meld) => totalTileCount + meld.tiles.length, 0);
  }

  function getSnapshotLayoutForOpponentSeat(
    seat: TableSeatView,
    normalHandSize: number,
    nowSeconds: number,
  ): OpponentSeatHandSnapshotLayout {
    const originalSeat = seat.originalSeat;
    return getOpponentSeatHandSnapshotLayout({
      gapAnimation: tedashiGapAnimations.getGapAnimation(originalSeat),
      nowSeconds,
      concealedTileCount: seat.concealedHand.length,
      openMeldTileCount: getOpenMeldTileCountForSeat(seat),
      normalHandSize,
      isAwaitingDiscardAfterCall: seat.isAwaitingDiscardAfterCall,
    });
  }

  function getDrawFlyInFromLocalPosition(
    seatPosition: Vec3,
    opponentDrawFlyInWallOrigin: OpponentDrawFlyInWallOrigin,
  ): Vec3 {
    if (opponentDrawFlyInWallOrigin.kind === OpponentDrawFlyInWallOriginKind.FromInferredRemoval) {
      return getWallDrawFlyInFromLocalPositionInSeatAnchor(
        seatPosition,
        opponentDrawFlyInWallOrigin.removal.perimeterStackIndex,
        opponentDrawFlyInWallOrigin.removal.positionInStack,
      );
    }
    return getWallTileLocalPosition(seatPosition, DRAW_SOURCE_WALL_STACK_INDEX, WallTileLayer.Top);
  }

  function syncOpponentConcealedHandTiles(options: {
    readonly seat: TableSeatView;
    readonly seatPosition: Vec3;
    readonly normalHandSize: number;
    readonly snapshotLayout: OpponentSeatHandSnapshotLayout;
    readonly opponentDrawFlyInWallOrigin: OpponentDrawFlyInWallOrigin;
  }): void {
    const originalSeat = options.seat.originalSeat;
    const { placement, isTsumoLayoutForPlacement, isGapCollapseInProgress } =
      options.snapshotLayout;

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
        const drawFromLocalPosition = getDrawFlyInFromLocalPosition(
          options.seatPosition,
          options.opponentDrawFlyInWallOrigin,
        );
        tileMoveAnimator.animateEntityIn(
          poolSlot.entity,
          drawFromLocalPosition,
          DRAWN_TILE_FLY_IN_DURATION_SECONDS,
        );
      }
    });
  }

  function setSeatHands(
    seats: readonly TableSeatView[],
    rulesetId: string,
    opponentTedashiAnimationSeed: string,
    setSeatHandsOptions?: SetSeatHandsOptions,
  ): readonly OpponentDiscardFlyIn[] {
    const opponentDrawFlyInWallOrigin =
      setSeatHandsOptions?.opponentDrawFlyInWallOrigin ??
      createFallbackOpponentDrawFlyInWallOrigin();
    tedashiGapAnimations.setSeatsForGapAnimation(seats);
    const normalHandSize = getNormalHandSizeForRulesetId(rulesetId);
    lastNormalHandSize = normalHandSize;
    const nowSeconds = animationClock.getAnimationNowSeconds();
    const opponentDiscardFlyIns: OpponentDiscardFlyIn[] = [];

    seats.forEach((seat) => {
      const originalSeat = seat.originalSeat;
      if (!seat.isOccupied || seat.isSelfSeat) {
        disableAllHandPoolSlotsForSeat(originalSeat);
        previousBySeat.delete(originalSeat);
        lastOpponentSeatByOriginal.delete(originalSeat);
        tedashiGapAnimations.clearSeat(originalSeat);
        return;
      }

      lastOpponentSeatByOriginal.set(originalSeat, seat);

      const concealedTileCount = seat.concealedHand.length;
      const discardCount = seat.discards.length;
      const previous = previousBySeat.get(originalSeat) ?? {
        concealedCount: concealedTileCount,
        discardCount,
      };
      const openMeldTileCount = getOpenMeldTileCountForSeat(seat);
      const seatPosition = getCompassSeatWorldPosition(originalSeat);

      const discardFlyInCreation = tedashiGapAnimations.createOpponentDiscardFlyInOnOpponentDiscard(
        {
          seat,
          previous,
          normalHandSize,
          openMeldTileCount,
          opponentTedashiAnimationSeed,
        },
      );
      if (discardFlyInCreation.kind === OpponentDiscardFlyInCreationKind.Created) {
        opponentDiscardFlyIns.push(discardFlyInCreation.flyIn);
      }

      const snapshotLayout = getSnapshotLayoutForOpponentSeat(seat, normalHandSize, nowSeconds);

      syncOpponentConcealedHandTiles({
        seat,
        seatPosition,
        normalHandSize,
        snapshotLayout,
        opponentDrawFlyInWallOrigin,
      });
      disableHandPoolSlotsPastConcealedCount(originalSeat, concealedTileCount);

      previousBySeat.set(originalSeat, { concealedCount: concealedTileCount, discardCount });
    });

    return opponentDiscardFlyIns;
  }

  return {
    setSeatHands,
    destroy: () => {
      tedashiGapAnimations.destroy();
    },
  };
}
