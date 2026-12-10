import { Entity, MeshInstance, StandardMaterial, type Texture, Vec3 } from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import {
  createDiscardPondTile3D,
  type SharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import { createDiscardPondTileFaceMaterial } from './hand-tile-materials.js';
import { applyDiscardPondTileBodyMaterials } from './discard-pond-tile-body-materials.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  getOpenMeldTileLocalEulerAnglesForSeat,
  getOpenMeldTileLocalPosition,
} from './open-meld-placement.js';
import { COMPASS_SEAT_WORLD_POSITIONS } from './table-world-layout.js';
import type { TableOpenMeld, TableSeatView } from './table-view-model.js';
import type { DiscardPondTileBodyMaterials } from './discard-pond-tile-body-materials.js';

type OpenMeldPoolSlot = {
  readonly seatIndex: number;
  readonly meldIndex: number;
  readonly tileIndex: number;
  readonly entity: Entity;
  readonly topFaceEntity: Entity;
  readonly bodyMaterials: DiscardPondTileBodyMaterials;
  tileId: TileId | undefined;
  displayLabel: string;
  isTsumogiri: boolean;
  faceMaterial: StandardMaterial | undefined;
};

export type TableSeatOpenMeldsSetup = {
  readonly setSeatOpenMelds: (
    seats: readonly TableSeatView[],
    selfCompassSeatIndex: number,
    selfHandTileCount: number,
    normalHandSize: number,
  ) => void;
};

export function createTableSeatOpenMelds(
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (seatIndex: number) => Entity,
  sharedDiscardMeshes: SharedDiscardPondTileMeshes,
): TableSeatOpenMeldsSetup {
  const pool: OpenMeldPoolSlot[] = [];

  function getSeatPosition(seatIndex: number): Vec3 {
    return COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? COMPASS_SEAT_WORLD_POSITIONS[0]!;
  }

  function ensurePoolSlot(
    seatIndex: number,
    meldIndex: number,
    tileIndex: number,
  ): OpenMeldPoolSlot {
    const existing = pool.find(
      (slot) =>
        slot.seatIndex === seatIndex &&
        slot.meldIndex === meldIndex &&
        slot.tileIndex === tileIndex,
    );
    if (existing !== undefined) {
      return existing;
    }
    const build = createDiscardPondTile3D(sharedDiscardMeshes);
    build.root.enabled = false;
    build.root.name = `open-meld-${seatIndex}-${meldIndex}-${tileIndex}`;
    getSeatAnchor(seatIndex).addChild(build.root);
    applyDiscardPondTileBodyMaterials(build.bodyMaterials);
    const poolSlot: OpenMeldPoolSlot = {
      seatIndex,
      meldIndex,
      tileIndex,
      entity: build.root,
      topFaceEntity: build.topFaceEntity,
      bodyMaterials: build.bodyMaterials,
      tileId: undefined,
      displayLabel: '',
      isTsumogiri: false,
      faceMaterial: undefined,
    };
    pool.push(poolSlot);
    return poolSlot;
  }

  function applyTextureToSlot(poolSlot: OpenMeldPoolSlot, texture: Texture): void {
    poolSlot.faceMaterial?.destroy();
    const material = createDiscardPondTileFaceMaterial(texture, poolSlot.isTsumogiri);
    poolSlot.faceMaterial = material;
    const meshInstance = new MeshInstance(sharedDiscardMeshes.topFaceMesh, material);
    const topFaceRender = poolSlot.topFaceEntity.render;
    if (topFaceRender !== undefined) {
      topFaceRender.meshInstances = [meshInstance];
    }
  }

  function syncSlotTexture(poolSlot: OpenMeldPoolSlot): void {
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
  }

  function getConcealedLayoutSlotCount(
    seat: TableSeatView,
    seatIndex: number,
    selfCompassSeatIndex: number,
    selfHandTileCount: number,
    normalHandSize: number,
  ): number {
    if (seatIndex === selfCompassSeatIndex) {
      return Math.max(selfHandTileCount, 1);
    }
    if (seat.concealedHand.length > 0) {
      return seat.concealedHand.length;
    }
    const meldTiles = seat.openMelds.length * 3;
    return Math.max(normalHandSize - meldTiles, 1);
  }

  function applyMeldTransform(
    poolSlot: OpenMeldPoolSlot,
    meld: TableOpenMeld,
    tileIndex: number,
    meldsNearerHandInSeat: readonly TableOpenMeld[],
    compassSeatIndex: number,
    seatPosition: Vec3,
    concealedLayoutSlotCount: number,
    normalHandSize: number,
  ): void {
    const meldTile = meld.tiles[tileIndex];
    if (meldTile === undefined) {
      return;
    }
    poolSlot.entity.setLocalPosition(
      getOpenMeldTileLocalPosition(
        seatPosition,
        compassSeatIndex,
        meld,
        tileIndex,
        meldsNearerHandInSeat,
        concealedLayoutSlotCount,
        normalHandSize,
      ),
    );
    const euler = getOpenMeldTileLocalEulerAnglesForSeat(seatPosition, meldTile.orientation);
    poolSlot.entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
  }

  function setSeatOpenMelds(
    seats: readonly TableSeatView[],
    selfCompassSeatIndex: number,
    selfHandTileCount: number,
    normalHandSize: number,
  ): void {
    seats.forEach((seat, seatIndex) => {
      if (!seat.isOccupied) {
        for (const poolSlot of pool) {
          if (poolSlot.seatIndex === seatIndex) {
            poolSlot.entity.enabled = false;
            poolSlot.tileId = undefined;
          }
        }
        return;
      }
      const openMelds = seat.openMelds;
      const seatPosition = getSeatPosition(seatIndex);
      const concealedLayoutSlotCount = getConcealedLayoutSlotCount(
        seat,
        seatIndex,
        selfCompassSeatIndex,
        selfHandTileCount,
        normalHandSize,
      );
      openMelds.forEach((meld, meldIndex) => {
        // Melds called later sit nearer the hand, so this meld's set starts beyond the span of
        // every meld called after it — see getOpenMeldSetStartAlongPlayerRight.
        const meldsNearerHandInSeat = openMelds.slice(meldIndex + 1);
        meld.tiles.forEach((meldTile, tileIndex) => {
          const poolSlot = ensurePoolSlot(seatIndex, meldIndex, tileIndex);
          poolSlot.tileId = meldTile.tileId;
          poolSlot.displayLabel = meldTile.displayLabel;
          poolSlot.isTsumogiri = meldTile.isTsumogiri;
          poolSlot.entity.enabled = true;
          applyMeldTransform(
            poolSlot,
            meld,
            tileIndex,
            meldsNearerHandInSeat,
            seatIndex,
            seatPosition,
            concealedLayoutSlotCount,
            normalHandSize,
          );
          syncSlotTexture(poolSlot);
        });
      });
      for (const poolSlot of pool) {
        if (poolSlot.seatIndex !== seatIndex) {
          continue;
        }
        if (poolSlot.meldIndex >= openMelds.length) {
          poolSlot.entity.enabled = false;
          poolSlot.tileId = undefined;
          continue;
        }
        const meld = openMelds[poolSlot.meldIndex];
        if (meld === undefined || poolSlot.tileIndex >= meld.tiles.length) {
          poolSlot.entity.enabled = false;
          poolSlot.tileId = undefined;
        }
      }
    });
  }

  return { setSeatOpenMelds };
}
