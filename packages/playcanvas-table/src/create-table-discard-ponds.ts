import {
  Entity,
  MeshInstance,
  StandardMaterial,
  type GraphicsDevice,
  type Texture,
  Vec3,
} from 'playcanvas';
import { OriginalSeat, type TileId } from '@paifu/game-protocol';
import {
  createDiscardPondTileFaceMaterial,
  createTsumogiriDiscardPondTileFaceMaterial,
} from './hand-tile-materials.js';
import {
  setDiscardPondTileBodyMaterials,
  setTsumogiriDiscardPondTileBodyMaterials,
  type DiscardPondTileBodyMaterials,
} from './discard-pond-tile-body-materials.js';
import {
  createDiscardPondTile3D,
  type SharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import {
  createLatestDiscardIndicator,
  type LatestDiscardIndicator,
} from './create-latest-discard-indicator.js';
import {
  getCompassSeatWorldPosition,
  getDiscardPondTileEulerAnglesForSeat,
  getDiscardPondTileLocalPosition,
} from './table-world-layout.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import type { OpponentDiscardFlyIn } from './create-table-seat-hands.js';
import type { TableSeatView } from './table-view-model.js';
import type { PlayCanvasApplicationUpdateObservable } from './playcanvas-application-update-observable.js';
import type { TileMoveAnimator } from './tile-move-animator.js';
import { OPPONENT_HAND_DISCARD_FLY_OUT_DURATION_SECONDS } from './opponent-seat-hand/opponent-hand-discard-animation-tuning.js';

/** Self-seat discards fly from the seat anchor center over this long, instead of snapping in. */
const SELF_SEAT_DISCARD_TILE_FLY_IN_DURATION_SECONDS = 0.35;

type DiscardPondPoolSlot = {
  readonly originalSeat: OriginalSeat;
  readonly discardIndex: number;
  readonly entity: Entity;
  readonly topFaceEntity: Entity;
  readonly bodyMaterials: DiscardPondTileBodyMaterials;
  tileId: TileId | undefined;
  isTsumogiri: boolean;
  faceMaterial: StandardMaterial | undefined;
};

export type TableDiscardPondsSetup = {
  readonly setSeatDiscards: (
    seats: readonly TableSeatView[],
    opponentDiscardFlyIns?: readonly OpponentDiscardFlyIn[],
  ) => void;
  readonly latestDiscardIndicator: LatestDiscardIndicator;
  /** Read-only pool slot lookup for {@link setLatestDiscardIndicatorAnchor}. */
  readonly getDiscardPoolSlotEntity: (
    originalSeat: OriginalSeat,
    discardIndex: number,
  ) => Entity | undefined;
  readonly destroy: () => void;
};

export function createTableDiscardPonds(
  graphicsDevice: GraphicsDevice,
  applicationUpdate: PlayCanvasApplicationUpdateObservable,
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (originalSeat: OriginalSeat) => Entity,
  sharedDiscardMeshes: SharedDiscardPondTileMeshes,
  tileMoveAnimator: TileMoveAnimator,
): TableDiscardPondsSetup {
  const pool: DiscardPondPoolSlot[] = [];
  const latestDiscardIndicator = createLatestDiscardIndicator(graphicsDevice, applicationUpdate);

  function ensurePoolSlot(originalSeat: OriginalSeat, discardIndex: number): DiscardPondPoolSlot {
    const existing = pool.find(
      (slot) => slot.originalSeat === originalSeat && slot.discardIndex === discardIndex,
    );
    if (existing !== undefined) {
      return existing;
    }
    const seatAnchor = getSeatAnchor(originalSeat);
    const build = createDiscardPondTile3D(sharedDiscardMeshes);
    build.root.name = `discard-${originalSeat}-${discardIndex}`;
    build.root.enabled = false;
    seatAnchor.addChild(build.root);
    const poolSlot: DiscardPondPoolSlot = {
      originalSeat,
      discardIndex,
      entity: build.root,
      topFaceEntity: build.topFaceEntity,
      bodyMaterials: build.bodyMaterials,
      tileId: undefined,
      isTsumogiri: false,
      faceMaterial: undefined,
    };
    pool.push(poolSlot);
    return poolSlot;
  }

  function setSlotTexture(poolSlot: DiscardPondPoolSlot, texture: Texture): void {
    poolSlot.faceMaterial?.destroy();
    let material: StandardMaterial;
    if (poolSlot.isTsumogiri) {
      material = createTsumogiriDiscardPondTileFaceMaterial(texture);
    } else {
      material = createDiscardPondTileFaceMaterial(texture);
    }
    poolSlot.faceMaterial = material;
    const meshInstance = new MeshInstance(sharedDiscardMeshes.topFaceMesh, material);
    const topFaceRender = poolSlot.topFaceEntity.render;
    if (topFaceRender !== undefined) {
      topFaceRender.meshInstances = [meshInstance];
    }
  }

  /** All tile textures are preloaded before any view model is applied — see createTableScene. */
  function syncSlotTexture(poolSlot: DiscardPondPoolSlot): void {
    const tileId = poolSlot.tileId;
    if (tileId === undefined) {
      return;
    }
    setSlotTexture(poolSlot, tileTextureCache.getLoadedTileFace(tileId));
  }

  function setDiscardTransform(
    poolSlot: DiscardPondPoolSlot,
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    discardIndex: number,
  ): void {
    poolSlot.entity.setLocalPosition(
      getDiscardPondTileLocalPosition(originalSeat, seatPosition, discardIndex),
    );
    const euler = getDiscardPondTileEulerAnglesForSeat(seatPosition);
    poolSlot.entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
  }

  function getDiscardPoolSlotEntity(
    originalSeat: OriginalSeat,
    discardIndex: number,
  ): Entity | undefined {
    return pool.find(
      (slot) => slot.originalSeat === originalSeat && slot.discardIndex === discardIndex,
    )?.entity;
  }

  function getOpponentFlyIn(
    opponentDiscardFlyIns: readonly OpponentDiscardFlyIn[] | undefined,
    originalSeat: OriginalSeat,
    discardIndex: number,
  ): OpponentDiscardFlyIn | undefined {
    return opponentDiscardFlyIns?.find(
      (flyIn) => flyIn.originalSeat === originalSeat && flyIn.discardIndex === discardIndex,
    );
  }

  function setSeatDiscards(
    seats: readonly TableSeatView[],
    opponentDiscardFlyIns?: readonly OpponentDiscardFlyIn[],
  ): void {
    seats.forEach((seat) => {
      const originalSeat = seat.originalSeat;
      const seatPosition = getCompassSeatWorldPosition(originalSeat);
      if (!seat.isOccupied) {
        for (const poolSlot of pool) {
          if (poolSlot.originalSeat === originalSeat) {
            poolSlot.entity.enabled = false;
            poolSlot.tileId = undefined;
          }
        }
        return;
      }
      seat.discards.forEach((discard, discardIndex) => {
        const poolSlot = ensurePoolSlot(originalSeat, discardIndex);
        const wasAlreadyOnTable = poolSlot.entity.enabled;
        poolSlot.tileId = discard.tileId;
        poolSlot.isTsumogiri = discard.isTsumogiri;
        poolSlot.entity.enabled = true;
        if (poolSlot.isTsumogiri) {
          setTsumogiriDiscardPondTileBodyMaterials(poolSlot.bodyMaterials);
        } else {
          setDiscardPondTileBodyMaterials(poolSlot.bodyMaterials);
        }
        setDiscardTransform(poolSlot, originalSeat, seatPosition, discardIndex);
        syncSlotTexture(poolSlot);
        if (!wasAlreadyOnTable) {
          const opponentFlyIn = getOpponentFlyIn(
            opponentDiscardFlyIns,
            originalSeat,
            discardIndex,
          );
          const flyFromLocalPosition =
            opponentFlyIn?.fromLocalPosition ??
            new Vec3(0, poolSlot.entity.getLocalPosition().y, 0);
          let flyDurationSeconds: number;
          if (opponentFlyIn !== undefined) {
            flyDurationSeconds = OPPONENT_HAND_DISCARD_FLY_OUT_DURATION_SECONDS;
          } else {
            flyDurationSeconds = SELF_SEAT_DISCARD_TILE_FLY_IN_DURATION_SECONDS;
          }
          tileMoveAnimator.animateEntityIn(
            poolSlot.entity,
            flyFromLocalPosition,
            flyDurationSeconds,
          );
        }
      });
      for (const poolSlot of pool) {
        if (
          poolSlot.originalSeat === originalSeat &&
          poolSlot.discardIndex >= seat.discards.length
        ) {
          poolSlot.entity.enabled = false;
          poolSlot.tileId = undefined;
        }
      }
    });
  }

  return {
    setSeatDiscards,
    latestDiscardIndicator,
    getDiscardPoolSlotEntity,
    destroy: () => {
      latestDiscardIndicator.destroy();
    },
  };
}
