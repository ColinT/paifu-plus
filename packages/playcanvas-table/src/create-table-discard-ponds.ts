import {
  Entity,
  MeshInstance,
  StandardMaterial,
  type AppBase,
  type Texture,
  Vec3,
} from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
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
  getDiscardCountBySeat,
  getNextLatestDiscardLocation,
  type LatestDiscardLocation,
} from './latest-discard-tracking.js';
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
  readonly bodyMaterials: DiscardPondTileBodyMaterials;
  tileId: TileId | undefined;
  isTsumogiri: boolean;
  faceMaterial: StandardMaterial | undefined;
};

export type TableDiscardPondsDebugState = {
  readonly latestDiscardLocation: LatestDiscardLocation;
  readonly previousDiscardCountBySeat: readonly (number | undefined)[];
  readonly poolSlotCount: number;
};

export type TableDiscardPondsSetup = {
  readonly setSeatDiscards: (seats: readonly TableSeatView[]) => void;
  readonly latestDiscardIndicator: LatestDiscardIndicator;
  readonly getDebugState: () => TableDiscardPondsDebugState;
};

export function createTableDiscardPonds(
  app: AppBase,
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (seatIndex: number) => Entity,
  sharedDiscardMeshes: SharedDiscardPondTileMeshes,
): TableDiscardPondsSetup {
  const pool: DiscardPondPoolSlot[] = [];
  const latestDiscardIndicator = createLatestDiscardIndicator(app);
  const previousDiscardCountBySeat: (number | undefined)[] = [
    undefined,
    undefined,
    undefined,
    undefined,
  ];
  let latestDiscardLocation: LatestDiscardLocation = null;

  function getSeatPosition(seatIndex: number): Vec3 {
    return COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? COMPASS_SEAT_WORLD_POSITIONS[0]!;
  }

  function ensurePoolSlot(seatIndex: number, discardIndex: number): DiscardPondPoolSlot {
    const existing = pool.find(
      (slot) => slot.seatIndex === seatIndex && slot.discardIndex === discardIndex,
    );
    if (existing !== undefined) {
      return existing;
    }
    const seatAnchor = getSeatAnchor(seatIndex);
    const build = createDiscardPondTile3D(sharedDiscardMeshes);
    build.root.name = `discard-${seatIndex}-${discardIndex}`;
    build.root.enabled = false;
    seatAnchor.addChild(build.root);
    const poolSlot: DiscardPondPoolSlot = {
      seatIndex,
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
    seatIndex: number,
    seatPosition: Vec3,
    discardIndex: number,
  ): void {
    poolSlot.entity.setLocalPosition(
      getDiscardPondTileLocalPosition(seatIndex, seatPosition, discardIndex),
    );
    const euler = getDiscardPondTileEulerAnglesForSeat(seatPosition);
    poolSlot.entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
  }

  function setLatestDiscardIndicatorVisible(location: LatestDiscardLocation): void {
    if (location === null) {
      latestDiscardIndicator.entity.enabled = false;
      return;
    }
    const poolSlot = pool.find(
      (slot) =>
        slot.seatIndex === location.seatIndex && slot.discardIndex === location.discardIndex,
    );
    if (poolSlot === undefined) {
      latestDiscardIndicator.entity.enabled = false;
      return;
    }
    poolSlot.entity.addChild(latestDiscardIndicator.entity);
    latestDiscardIndicator.entity.enabled = true;
  }

  function setSeatDiscards(seats: readonly TableSeatView[]): void {
    const previousCountsBeforeUpdate = [...previousDiscardCountBySeat];
    latestDiscardLocation = getNextLatestDiscardLocation(
      seats,
      previousDiscardCountBySeat,
      latestDiscardLocation,
    );
    const discardCountBySeat = getDiscardCountBySeat(seats);
    console.debug('[latest-discard-debug]', {
      previousDiscardCountBySeat: previousCountsBeforeUpdate,
      discardCountBySeat,
      latestDiscardLocation,
    });
    seats.forEach((seat, seatIndex) => {
      previousDiscardCountBySeat[seatIndex] = discardCountBySeat[seatIndex];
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
        poolSlot.isTsumogiri = discard.isTsumogiri;
        poolSlot.entity.enabled = true;
        setDiscardTransform(poolSlot, seatIndex, seatPosition, discardIndex);
        syncSlotTexture(poolSlot);
      });
      for (const poolSlot of pool) {
        if (poolSlot.seatIndex === seatIndex && poolSlot.discardIndex >= seat.discards.length) {
          poolSlot.entity.enabled = false;
          poolSlot.tileId = undefined;
        }
      }
    });
    setLatestDiscardIndicatorVisible(latestDiscardLocation);
  }

  function getDebugState(): TableDiscardPondsDebugState {
    return {
      latestDiscardLocation,
      previousDiscardCountBySeat: [...previousDiscardCountBySeat],
      poolSlotCount: pool.length,
    };
  }

  return { setSeatDiscards, latestDiscardIndicator, getDebugState };
}
