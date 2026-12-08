import {
  type AppBase,
  Entity,
  MeshInstance,
  StandardMaterial,
  type Texture,
  Vec3,
} from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import {
  createDiscardPondTileFaceMaterial,
  getDiscardTileSideCaramelColor,
  getDiscardTileSideCreamColor,
  setDiscardPondTileFaceMaterial,
  setHandTileSolidColorMaterial,
} from './hand-tile-materials.js';
import {
  createDiscardPondTile3D,
  createSharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import {
  COMPASS_SEAT_WORLD_POSITIONS,
  getDiscardPondTileEulerAnglesForSeat,
  getDiscardPondTileLocalPosition,
} from './table-world-layout.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import type { TableSeatView } from './table-view-model.js';

type DiscardPondPoolSlot = {
  readonly seatIndex: number;
  readonly discardIndex: number;
  readonly entity: Entity;
  readonly topFaceEntity: Entity;
  tileId: TileId | undefined;
  displayLabel: string;
  isTsumogiri: boolean;
  faceMaterial: StandardMaterial | undefined;
};

export type TableDiscardPondsSetup = {
  readonly setSeatDiscards: (seats: readonly TableSeatView[]) => void;
  readonly setDiscardPondFaceMaterials: () => void;
};

export function createTableDiscardPonds(
  application: AppBase,
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (seatIndex: number) => Entity,
): TableDiscardPondsSetup {
  const pool: DiscardPondPoolSlot[] = [];
  const sharedDiscardMeshes = createSharedDiscardPondTileMeshes(application);

  const getSeatPosition = (seatIndex: number) =>
    COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? COMPASS_SEAT_WORLD_POSITIONS[0]!;

  const ensurePoolSlot = (seatIndex: number, discardIndex: number): DiscardPondPoolSlot => {
    const existing = pool.find(
      (slot) => slot.seatIndex === seatIndex && slot.discardIndex === discardIndex,
    );
    if (existing !== undefined) {
      return existing;
    }
    const seatAnchor = getSeatAnchor(seatIndex);
    const build = createDiscardPondTile3D(application, sharedDiscardMeshes);
    build.root.name = `discard-${seatIndex}-${discardIndex}`;
    build.root.enabled = false;
    seatAnchor.addChild(build.root);
    const poolSlot: DiscardPondPoolSlot = {
      seatIndex,
      discardIndex,
      entity: build.root,
      topFaceEntity: build.topFaceEntity,
      tileId: undefined,
      displayLabel: '',
      isTsumogiri: false,
      faceMaterial: undefined,
    };
    pool.push(poolSlot);
    return poolSlot;
  };

  const applyTextureToSlot = (poolSlot: DiscardPondPoolSlot, texture: Texture): void => {
    poolSlot.faceMaterial?.destroy();
    const material = createDiscardPondTileFaceMaterial(texture, poolSlot.isTsumogiri);
    poolSlot.faceMaterial = material;
    const meshInstance = new MeshInstance(sharedDiscardMeshes.topFaceMesh, material);
    const topFaceRender = poolSlot.topFaceEntity.render;
    if (topFaceRender !== undefined) {
      topFaceRender.meshInstances = [meshInstance];
    }
  };

  const syncSlotTexture = (poolSlot: DiscardPondPoolSlot): void => {
    const tileId = poolSlot.tileId;
    if (tileId === undefined) {
      return;
    }
    const cachedTexture = tileTextureCache.getLoadedTileFace(tileId);
    if (cachedTexture !== undefined) {
      applyTextureToSlot(poolSlot, cachedTexture);
    }
    void tileTextureCache.ensureLoaded(tileId, poolSlot.displayLabel).then((texture) => {
      if (poolSlot.tileId !== tileId) {
        return;
      }
      applyTextureToSlot(poolSlot, texture);
    });
  };

  const applyDiscardTransform = (
    poolSlot: DiscardPondPoolSlot,
    seatIndex: number,
    seatPosition: Vec3,
    discardIndex: number,
  ): void => {
    poolSlot.entity.setLocalPosition(
      getDiscardPondTileLocalPosition(seatIndex, seatPosition, discardIndex),
    );
    const euler = getDiscardPondTileEulerAnglesForSeat(seatPosition);
    poolSlot.entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
  };

  const setSeatDiscards = (seats: readonly TableSeatView[]): void => {
    seats.forEach((seat, seatIndex) => {
      const seatPosition = getSeatPosition(seatIndex);
      if (!seat.isOccupied) {
        for (const poolSlot of pool) {
          if (poolSlot.seatIndex === seatIndex) {
            poolSlot.entity.enabled = false;
            poolSlot.tileId = undefined;
          }
        }
        return;
      }
      seat.discards.forEach((discard, discardIndex) => {
        const poolSlot = ensurePoolSlot(seatIndex, discardIndex);
        poolSlot.tileId = discard.tileId;
        poolSlot.displayLabel = discard.displayLabel;
        poolSlot.isTsumogiri = discard.isTsumogiri;
        poolSlot.entity.enabled = true;
        applyDiscardTransform(poolSlot, seatIndex, seatPosition, discardIndex);
        syncSlotTexture(poolSlot);
      });
      for (const poolSlot of pool) {
        if (poolSlot.seatIndex === seatIndex && poolSlot.discardIndex >= seat.discards.length) {
          poolSlot.entity.enabled = false;
          poolSlot.tileId = undefined;
        }
      }
    });
  };

  const setDiscardPondFaceMaterials = (): void => {
    for (const poolSlot of pool) {
      if (poolSlot.faceMaterial !== undefined) {
        setDiscardPondTileFaceMaterial(poolSlot.faceMaterial, poolSlot.isTsumogiri);
      }
      let bodyRender: Entity['render'] = undefined;
      for (const child of poolSlot.entity.children) {
        if (child instanceof Entity && child.name === 'body') {
          bodyRender = child.render;
          break;
        }
      }
      const bodyMeshInstances = bodyRender?.meshInstances ?? [];
      const caramelMaterial = bodyMeshInstances[0]?.material;
      if (caramelMaterial instanceof StandardMaterial) {
        setHandTileSolidColorMaterial(caramelMaterial, getDiscardTileSideCaramelColor());
      }
      const creamMaterial = bodyMeshInstances[1]?.material;
      if (creamMaterial instanceof StandardMaterial) {
        setHandTileSolidColorMaterial(creamMaterial, getDiscardTileSideCreamColor());
      }
    }
  };

  return { setSeatDiscards, setDiscardPondFaceMaterials };
}
