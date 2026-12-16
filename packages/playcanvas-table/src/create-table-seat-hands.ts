import { Entity, type AppBase, type Texture, Vec3 } from 'playcanvas';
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
import { getTedashiPhantomGapSlotIndex } from './get-tedashi-phantom-gap-slot-index.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  OPPONENT_HAND_DISCARD_FLY_OUT_DURATION_SECONDS,
  OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS,
  OPPONENT_HAND_TEDASHI_GAP_HOLD_SECONDS,
} from './opponent-hand-discard-animation-tuning.js';
import {
  getSeatHandTileLocalEulerAnglesForSeat,
  getSeatHandTileLocalPosition,
} from './seat-hand-placement.js';
import { getCompassSeatWorldPosition } from './table-world-layout.js';
import type { TableSeatConcealedSlot } from './table-seat-concealed-slot.js';
import type { TableSeatView } from './table-view-model.js';
import type { TileMoveAnimator } from './tile-move-animator.js';
import { getWallTileLocalPosition, WallTileLayer } from './wall-placement.js';

/** Drawn tiles fly in from the near wall stack over this long, instead of snapping in. */
const DRAWN_TILE_FLY_IN_DURATION_SECONDS = 0.45;
/** Draws come from the seat's own closest wall stack (stack 0, top layer). */
const DRAW_SOURCE_WALL_STACK_INDEX = 0;

enum OpponentTedashiGapPhase {
  Hold = 'hold',
  Collapse = 'collapse',
}

type OpponentTedashiGapAnimation = {
  readonly gapSlotIndex: number;
  readonly displaySlotCount: number;
  readonly finalSlotCount: number;
  readonly normalHandSize: number;
  readonly openMeldTileCount: number;
  readonly isTsumoLayout: boolean;
  phase: OpponentTedashiGapPhase;
  phaseElapsedSeconds: number;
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

export type OpponentDiscardFlyIn = {
  readonly originalSeat: OriginalSeat;
  readonly discardIndex: number;
  readonly fromLocalPosition: Vec3;
};

export type TableSeatHandsSetup = {
  readonly setSeatHands: (
    seats: readonly TableSeatView[],
    rulesetId: string,
    opponentTedashiAnimationSeed: string,
  ) => readonly OpponentDiscardFlyIn[];
};

export function createTableSeatHands(
  app: AppBase,
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (originalSeat: OriginalSeat) => Entity,
  sharedHandMeshes: SharedSeatHandTileMeshes,
  tileMoveAnimator: TileMoveAnimator,
): TableSeatHandsSetup {
  const pool: SeatHandPoolSlot[] = [];
  const previousBySeat = new Map<OriginalSeat, SeatHandPreviousSnapshot>();
  const tedashiGapBySeat = new Map<OriginalSeat, OpponentTedashiGapAnimation>();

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

  function getIsTsumoLayout(
    layoutSlotCount: number,
    openMeldTileCount: number,
    normalHandSize: number,
    isAwaitingDiscardAfterCall: boolean,
  ): boolean {
    return layoutSlotCount + openMeldTileCount >= normalHandSize && !isAwaitingDiscardAfterCall;
  }

  function getLayoutSlotIndexForConcealedTile(
    concealedTileIndex: number,
    gapAnimation: OpponentTedashiGapAnimation | undefined,
  ): number {
    if (gapAnimation === undefined || gapAnimation.phase !== OpponentTedashiGapPhase.Hold) {
      return concealedTileIndex;
    }
    if (concealedTileIndex < gapAnimation.gapSlotIndex) {
      return concealedTileIndex;
    }
    return concealedTileIndex + 1;
  }

  function getLayoutSlotCount(
    concealedTileCount: number,
    gapAnimation: OpponentTedashiGapAnimation | undefined,
  ): number {
    if (gapAnimation === undefined) {
      return concealedTileCount;
    }
    if (gapAnimation.phase === OpponentTedashiGapPhase.Hold) {
      return gapAnimation.displaySlotCount;
    }
    return gapAnimation.finalSlotCount;
  }

  function getHandTileLocalPosition(
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    concealedTileIndex: number,
    concealedTileCount: number,
    gapAnimation: OpponentTedashiGapAnimation | undefined,
    isTsumoLayout: boolean,
    normalHandSize: number,
  ): Vec3 {
    const layoutSlotCount = getLayoutSlotCount(concealedTileCount, gapAnimation);
    const layoutSlotIndex = getLayoutSlotIndexForConcealedTile(concealedTileIndex, gapAnimation);
    return getSeatHandTileLocalPosition(
      seatPosition,
      originalSeat,
      layoutSlotIndex,
      layoutSlotCount,
      isTsumoLayout,
      normalHandSize,
    );
  }

  function setHandTransform(
    poolSlot: SeatHandPoolSlot,
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    concealedTileIndex: number,
    concealedTileCount: number,
    gapAnimation: OpponentTedashiGapAnimation | undefined,
    isTsumoLayout: boolean,
    normalHandSize: number,
  ): void {
    poolSlot.entity.setLocalPosition(
      getHandTileLocalPosition(
        originalSeat,
        seatPosition,
        concealedTileIndex,
        concealedTileCount,
        gapAnimation,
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

  function getDiscardFlyFromPosition(
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    layoutSlotIndex: number,
    layoutSlotCount: number,
    isTsumoLayout: boolean,
    normalHandSize: number,
  ): Vec3 {
    return getSeatHandTileLocalPosition(
      seatPosition,
      originalSeat,
      layoutSlotIndex,
      layoutSlotCount,
      isTsumoLayout,
      normalHandSize,
    );
  }

  function startTedashiGapCollapse(
    originalSeat: OriginalSeat,
    gapAnimation: OpponentTedashiGapAnimation,
    seat: TableSeatView,
    seatPosition: Vec3,
    concealedHand: readonly TableSeatConcealedSlot[],
  ): void {
    gapAnimation.phase = OpponentTedashiGapPhase.Collapse;
    gapAnimation.phaseElapsedSeconds = 0;
    const isTsumoLayout = getIsTsumoLayout(
      gapAnimation.finalSlotCount,
      gapAnimation.openMeldTileCount,
      gapAnimation.normalHandSize,
      seat.isAwaitingDiscardAfterCall,
    );
    concealedHand.forEach((concealedSlot, concealedTileIndex) => {
      const poolSlot = ensurePoolSlot(originalSeat, concealedTileIndex);
      if (!poolSlot.entity.enabled) {
        return;
      }
      const collapseTarget = getHandTileLocalPosition(
        originalSeat,
        seatPosition,
        concealedTileIndex,
        concealedHand.length,
        undefined,
        isTsumoLayout,
        gapAnimation.normalHandSize,
      );
      tileMoveAnimator.animateEntityTo(
        poolSlot.entity,
        collapseTarget,
        OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS,
      );
    });
  }

  function setSeatHands(
    seats: readonly TableSeatView[],
    rulesetId: string,
    opponentTedashiAnimationSeed: string,
  ): readonly OpponentDiscardFlyIn[] {
    const normalHandSize = getNormalHandSizeForRulesetId(rulesetId);
    const opponentDiscardFlyIns: OpponentDiscardFlyIn[] = [];

    seats.forEach((seat) => {
      const originalSeat = seat.originalSeat;
      if (!seat.isOccupied || seat.isSelfSeat) {
        for (const poolSlot of pool) {
          if (poolSlot.originalSeat === originalSeat) {
            poolSlot.entity.enabled = false;
            poolSlot.tileId = undefined;
            poolSlot.isHidden = true;
          }
        }
        previousBySeat.delete(originalSeat);
        tedashiGapBySeat.delete(originalSeat);
        return;
      }

      const concealedHand = seat.concealedHand;
      const concealedTileCount = concealedHand.length;
      const discardCount = seat.discards.length;
      const previous = previousBySeat.get(originalSeat) ?? {
        concealedCount: concealedTileCount,
        discardCount,
      };
      const openMeldTileCount = seat.openMelds.reduce(
        (totalTileCount, meld) => totalTileCount + meld.tiles.length,
        0,
      );
      const seatPosition = getCompassSeatWorldPosition(originalSeat);
      let gapAnimation = tedashiGapBySeat.get(originalSeat);

      const isOpponentDiscard =
        discardCount === previous.discardCount + 1 &&
        concealedTileCount === previous.concealedCount - 1 &&
        gapAnimation === undefined;
      if (isOpponentDiscard) {
        const latestDiscard = seat.discards[discardCount - 1];
        const concealedCountBeforeDiscard = previous.concealedCount;
        const hadTsumoLayout = getIsTsumoLayout(
          concealedCountBeforeDiscard,
          openMeldTileCount,
          normalHandSize,
          seat.isAwaitingDiscardAfterCall,
        );
        if (latestDiscard !== undefined && latestDiscard.isTsumogiri) {
          const tsumoLayoutSlotIndex = concealedCountBeforeDiscard - 1;
          opponentDiscardFlyIns.push({
            originalSeat,
            discardIndex: discardCount - 1,
            fromLocalPosition: getDiscardFlyFromPosition(
              originalSeat,
              seatPosition,
              tsumoLayoutSlotIndex,
              concealedCountBeforeDiscard,
              hadTsumoLayout,
              normalHandSize,
            ),
          });
        } else if (latestDiscard !== undefined) {
          const gapSlotIndex = getTedashiPhantomGapSlotIndex(
            opponentTedashiAnimationSeed,
            originalSeat,
            discardCount - 1,
            concealedCountBeforeDiscard,
          );
          gapAnimation = {
            gapSlotIndex,
            displaySlotCount: concealedCountBeforeDiscard,
            finalSlotCount: concealedTileCount,
            normalHandSize,
            openMeldTileCount,
            isTsumoLayout: hadTsumoLayout,
            phase: OpponentTedashiGapPhase.Hold,
            phaseElapsedSeconds: 0,
          };
          tedashiGapBySeat.set(originalSeat, gapAnimation);
          opponentDiscardFlyIns.push({
            originalSeat,
            discardIndex: discardCount - 1,
            fromLocalPosition: getDiscardFlyFromPosition(
              originalSeat,
              seatPosition,
              gapSlotIndex,
              concealedCountBeforeDiscard,
              hadTsumoLayout,
              normalHandSize,
            ),
          });
        }
      }

      const activeGapAnimation =
        gapAnimation?.phase === OpponentTedashiGapPhase.Collapse ? undefined : gapAnimation;
      const layoutIsTsumo = getIsTsumoLayout(
        getLayoutSlotCount(concealedTileCount, activeGapAnimation),
        openMeldTileCount,
        normalHandSize,
        seat.isAwaitingDiscardAfterCall,
      );
      const useStoredTsumoLayout =
        activeGapAnimation !== undefined && activeGapAnimation.phase === OpponentTedashiGapPhase.Hold;

      concealedHand.forEach((concealedSlot, concealedTileIndex) => {
        const poolSlot = ensurePoolSlot(originalSeat, concealedTileIndex);
        const wasAlreadyInHand = poolSlot.entity.enabled;
        setConcealedSlotToPoolSlot(poolSlot, concealedSlot);
        poolSlot.entity.enabled = true;
        const isTsumoLayout = useStoredTsumoLayout
          ? activeGapAnimation!.isTsumoLayout
          : layoutIsTsumo;
        if (activeGapAnimation?.phase !== OpponentTedashiGapPhase.Collapse) {
          setHandTransform(
            poolSlot,
            originalSeat,
            seatPosition,
            concealedTileIndex,
            concealedTileCount,
            activeGapAnimation,
            isTsumoLayout,
            normalHandSize,
          );
        }
        syncSlotTexture(poolSlot);
        if (!wasAlreadyInHand && activeGapAnimation === undefined) {
          const drawFromLocalPosition = getWallTileLocalPosition(
            seatPosition,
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
      for (const poolSlot of pool) {
        if (poolSlot.originalSeat === originalSeat && poolSlot.slotIndex >= concealedTileCount) {
          poolSlot.entity.enabled = false;
          poolSlot.tileId = undefined;
          poolSlot.isHidden = true;
        }
      }

      previousBySeat.set(originalSeat, { concealedCount: concealedTileCount, discardCount });
    });

    return opponentDiscardFlyIns;
  }

  function updateTedashiGapAnimations(deltaTimeSeconds: number): void {
    for (const [originalSeat, gapAnimation] of [...tedashiGapBySeat]) {
      gapAnimation.phaseElapsedSeconds += deltaTimeSeconds;
      if (gapAnimation.phase === OpponentTedashiGapPhase.Hold) {
        if (gapAnimation.phaseElapsedSeconds < OPPONENT_HAND_TEDASHI_GAP_HOLD_SECONDS) {
          continue;
        }
        const seat = seatsForGapAnimation.get(originalSeat);
        if (seat === undefined) {
          tedashiGapBySeat.delete(originalSeat);
          continue;
        }
        const seatPosition = getCompassSeatWorldPosition(originalSeat);
        startTedashiGapCollapse(originalSeat, gapAnimation, seat, seatPosition, seat.concealedHand);
        continue;
      }
      if (gapAnimation.phaseElapsedSeconds >= OPPONENT_HAND_TEDASHI_GAP_COLLAPSE_SECONDS) {
        tedashiGapBySeat.delete(originalSeat);
      }
    }
  }

  const seatsForGapAnimation = new Map<OriginalSeat, TableSeatView>();

  const wrappedSetSeatHands = (
    seats: readonly TableSeatView[],
    rulesetId: string,
    opponentTedashiAnimationSeed: string,
  ): readonly OpponentDiscardFlyIn[] => {
    seatsForGapAnimation.clear();
    for (const seat of seats) {
      if (seat.isOccupied && !seat.isSelfSeat) {
        seatsForGapAnimation.set(seat.originalSeat, seat);
      }
    }
    return setSeatHands(seats, rulesetId, opponentTedashiAnimationSeed);
  };

  app.on('update', (deltaTime: number) => {
    updateTedashiGapAnimations(deltaTime);
  });

  return { setSeatHands: wrappedSetSeatHands };
}
