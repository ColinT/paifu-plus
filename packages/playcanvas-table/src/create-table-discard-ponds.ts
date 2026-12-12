import {
  Entity,
  MeshInstance,
  StandardMaterial,
  type AppBase,
  type Texture,
  Vec3,
} from 'playcanvas';
import { OriginalSeat, type TileId } from '@paifu/game-protocol';
import { createDiscardPondTileFaceMaterial } from './hand-tile-materials.js';
import { type DiscardPondTileBodyMaterials } from './discard-pond-tile-body-materials.js';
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
import type { TableSeatView } from './table-view-model.js';
import type { TileMoveAnimator } from './tile-move-animator.js';

/** Discarded tiles fly from the hand into the pond over this long, instead of snapping in. */
const DISCARD_TILE_FLY_IN_DURATION_SECONDS = 0.35;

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
  readonly setSeatDiscards: (seats: readonly TableSeatView[]) => void;
  readonly latestDiscardIndicator: LatestDiscardIndicator;
  /** Read-only pool slot lookup for {@link setLatestDiscardIndicatorAnchor}. */
  readonly getDiscardPoolSlotEntity: (
    originalSeat: OriginalSeat,
    discardIndex: number,
  ) => Entity | undefined;
};

export function createTableDiscardPonds(
  app: AppBase,
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (originalSeat: OriginalSeat) => Entity,
  sharedDiscardMeshes: SharedDiscardPondTileMeshes,
  tileMoveAnimator: TileMoveAnimator,
): TableDiscardPondsSetup {
  const pool: DiscardPondPoolSlot[] = [];
  const latestDiscardIndicator = createLatestDiscardIndicator(app);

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
    const material = createDiscardPondTileFaceMaterial(texture, poolSlot.isTsumogiri);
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

  function setSeatDiscards(seats: readonly TableSeatView[]): void {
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
        setDiscardTransform(poolSlot, originalSeat, seatPosition, discardIndex);
        syncSlotTexture(poolSlot);
        if (!wasAlreadyOnTable) {
          const flyFromLocalPosition = new Vec3(0, poolSlot.entity.getLocalPosition().y, 0);
          tileMoveAnimator.animateEntityIn(
            poolSlot.entity,
            flyFromLocalPosition,
            DISCARD_TILE_FLY_IN_DURATION_SECONDS,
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
  };
}
