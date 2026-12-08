import {
  type AppBase,
  Entity,
  Mesh,
  MeshInstance,
  PlaneGeometry,
  StandardMaterial,
  type Texture,
  Vec3,
} from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import { createTableFeltFaceMaterial } from './hand-tile-materials.js';
import {
  COMPASS_SEAT_WORLD_POSITIONS,
  getDiscardPondTileEulerAngles,
  getDiscardPondTileHalfExtents,
  getDiscardPondTileLocalPosition,
} from './table-world-layout.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import type { TableSeatView } from './table-view-model.js';

type DiscardPondPoolSlot = {
  readonly seatIndex: number;
  readonly discardIndex: number;
  readonly entity: Entity;
  tileId: TileId | undefined;
  displayLabel: string;
  isTsumogiri: boolean;
  material: StandardMaterial | undefined;
};

export type TableDiscardPondsSetup = {
  readonly setSeatDiscards: (seats: readonly TableSeatView[]) => void;
};

export function createTableDiscardPonds(
  application: AppBase,
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (seatIndex: number) => Entity,
): TableDiscardPondsSetup {
  const pool: DiscardPondPoolSlot[] = [];
  const tileMesh = Mesh.fromGeometry(
    application.graphicsDevice,
    new PlaneGeometry({
      halfExtents: getDiscardPondTileHalfExtents(),
      widthSegments: 1,
      lengthSegments: 1,
    }),
  );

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
    const entity = new Entity(`discard-${seatIndex}-${discardIndex}`);
    entity.enabled = false;
    seatAnchor.addChild(entity);
    const poolSlot: DiscardPondPoolSlot = {
      seatIndex,
      discardIndex,
      entity,
      tileId: undefined,
      displayLabel: '',
      isTsumogiri: false,
      material: undefined,
    };
    pool.push(poolSlot);
    return poolSlot;
  };

  const applyTextureToSlot = (poolSlot: DiscardPondPoolSlot, texture: Texture): void => {
    const isDimmed = poolSlot.isTsumogiri;
    poolSlot.material?.destroy();
    const material = createTableFeltFaceMaterial(texture, !isDimmed);
    poolSlot.material = material;
    const meshInstance = new MeshInstance(tileMesh, material);
    const render = poolSlot.entity.render;
    if (render !== undefined) {
      render.meshInstances = [meshInstance];
    } else {
      poolSlot.entity.addComponent('render', { meshInstances: [meshInstance] });
    }
  };

  const syncSlotTexture = (poolSlot: DiscardPondPoolSlot): void => {
    const tileId = poolSlot.tileId;
    if (tileId === undefined) {
      return;
    }
    const cachedTexture = tileTextureCache.getLoadedHandSprite(tileId);
    if (cachedTexture !== undefined) {
      applyTextureToSlot(poolSlot, cachedTexture);
    }
    void tileTextureCache.ensureHandSpriteLoaded(tileId, poolSlot.displayLabel).then((texture) => {
      if (poolSlot.tileId !== tileId) {
        return;
      }
      applyTextureToSlot(poolSlot, texture);
    });
  };

  const applyDiscardTransform = (
    poolSlot: DiscardPondPoolSlot,
    seatPosition: Vec3,
    discardIndex: number,
  ): void => {
    const tileLocalPosition = getDiscardPondTileLocalPosition(seatPosition, discardIndex);
    poolSlot.entity.setLocalPosition(tileLocalPosition);
    const euler = getDiscardPondTileEulerAngles(seatPosition, tileLocalPosition);
    poolSlot.entity.setEulerAngles(euler.x, euler.y, euler.z);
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
        applyDiscardTransform(poolSlot, seatPosition, discardIndex);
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

  return { setSeatDiscards };
}
