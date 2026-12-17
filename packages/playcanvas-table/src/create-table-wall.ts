import { Entity, MeshInstance, StandardMaterial, type Vec3 } from 'playcanvas';
import type { TileId } from '@paifu/tiles';
import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from '@paifu/game-protocol';
import type { SharedDiscardPondTileMeshes } from './create-discard-pond-tile-3d.js';
import { createDiscardPondTileFaceMaterial } from './hand-tile-materials.js';
import { getCompassSeatWorldPosition } from './table-world-layout.js';
import { getCompassOrderIndexForOriginalSeat } from './original-seat-compass-order.js';
import { createWallTile3D } from './create-wall-tile-3d.js';
import {
  setWallTileMaterials,
  setWallTileMaterialsDeadWallDebugTint,
  type WallTileMaterials,
} from './set-wall-tile-materials.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  getPerimeterStackIndexForWallSideStack,
  getWallBreakRotationOffset,
  getWallDrawOrderIndex,
  getWallSlotDrawOrderIndexFromBreak,
  getWallTileFaceUpLocalEulerAngles,
  getWallTileFaceUpLocalPosition,
  getWallTileLocalEulerAngles,
  getWallTileLocalPosition,
  isWallSlotRemaining,
  WALL_SLOT_COUNT,
  WALL_STACKS_PER_SIDE,
  WallTileLayer,
} from './wall-placement.js';
import { FaceDownBevelTileChildEntityName } from './face-down-bevel-tile-entity-name.js';

type WallPoolSlot = {
  readonly sideIndex: number;
  readonly canonicalDrawOrderIndex: number;
  readonly seatPosition: Vec3;
  readonly stackIndex: number;
  readonly layerIndex: WallTileLayer;
  readonly entity: Entity;
  readonly topFaceEntity: Entity;
  readonly materials: WallTileMaterials;
  faceMaterial: StandardMaterial | undefined;
  isDoraFaceUp: boolean;
};

export type TableWallSetup = {
  readonly setWallBreak: (
    breakOriginalSeat: OriginalSeat,
    breakStackIndexFromPlayerRight: number,
  ) => void;
  readonly setWallView: (options: {
    readonly wallRemaining: number;
    readonly deadWallTileCount: number;
    readonly doraIndicatorTileIds: readonly TileId[];
    readonly doraIndicatorPerimeterStackIndices: readonly number[];
  }) => void;
};

function setWallTileTransform(
  entity: Entity,
  seatPosition: Vec3,
  stackIndex: number,
  layerIndex: WallTileLayer,
): void {
  entity.setLocalPosition(getWallTileLocalPosition(seatPosition, stackIndex, layerIndex));
  const euler = getWallTileLocalEulerAngles(seatPosition);
  entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
}

export function createTableWall(
  sharedDiscardMeshes: SharedDiscardPondTileMeshes,
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (originalSeat: OriginalSeat) => Entity,
): TableWallSetup {
  const pool: WallPoolSlot[] = [];
  const layers = [WallTileLayer.Bottom, WallTileLayer.Top];

  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const sideIndex = getCompassOrderIndexForOriginalSeat(originalSeat);
    const seatPosition = getCompassSeatWorldPosition(originalSeat);
    const seatAnchor = getSeatAnchor(originalSeat);
    for (let stackIndex = 0; stackIndex < WALL_STACKS_PER_SIDE; stackIndex += 1) {
      for (const layerIndex of layers) {
        const build = createWallTile3D(sharedDiscardMeshes);
        const entity = build.root;
        entity.name = `wall-${originalSeat}-${stackIndex}-${layerIndex}`;
        entity.enabled = false;
        setWallTileTransform(entity, seatPosition, stackIndex, layerIndex);
        seatAnchor.addChild(entity);
        const topFaceEntity = entity.findByName(FaceDownBevelTileChildEntityName.TopFace) as Entity;
        pool.push({
          sideIndex,
          canonicalDrawOrderIndex: getWallDrawOrderIndex(sideIndex, stackIndex, layerIndex),
          seatPosition,
          stackIndex,
          layerIndex,
          entity,
          topFaceEntity,
          materials: build.materials,
          faceMaterial: undefined,
          isDoraFaceUp: false,
        });
      }
    }
  }

  let wallBreakRotationOffset = 0;

  function setWallBreak(
    breakOriginalSeat: OriginalSeat,
    breakStackIndexFromPlayerRight: number,
  ): void {
    wallBreakRotationOffset = getWallBreakRotationOffset(
      getCompassOrderIndexForOriginalSeat(breakOriginalSeat),
      breakStackIndexFromPlayerRight,
    );
  }

  function setWallTileFaceDownTransform(poolSlot: WallPoolSlot): void {
    setWallTileTransform(
      poolSlot.entity,
      poolSlot.seatPosition,
      poolSlot.stackIndex,
      poolSlot.layerIndex,
    );
    poolSlot.isDoraFaceUp = false;
  }

  function setWallTileFaceUpTransform(poolSlot: WallPoolSlot): void {
    poolSlot.entity.setLocalPosition(
      getWallTileFaceUpLocalPosition(
        poolSlot.seatPosition,
        poolSlot.stackIndex,
        poolSlot.layerIndex,
      ),
    );
    const euler = getWallTileFaceUpLocalEulerAngles(poolSlot.seatPosition);
    poolSlot.entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
    poolSlot.isDoraFaceUp = true;
  }

  function setDoraFace(poolSlot: WallPoolSlot, tileId: TileId): void {
    if (!poolSlot.isDoraFaceUp) {
      setWallTileFaceUpTransform(poolSlot);
    }
    poolSlot.faceMaterial?.destroy();
    const material = createDiscardPondTileFaceMaterial(tileTextureCache.getLoadedTileFace(tileId));
    poolSlot.faceMaterial = material;
    const topFaceRender = poolSlot.topFaceEntity.render;
    if (topFaceRender !== undefined) {
      topFaceRender.meshInstances = [new MeshInstance(sharedDiscardMeshes.topFaceMesh, material)];
    }
  }

  function clearDoraFace(
    poolSlot: WallPoolSlot,
    undersideFaceMaterial: StandardMaterial = poolSlot.materials.undersideFaceMaterial,
  ): void {
    poolSlot.faceMaterial?.destroy();
    poolSlot.faceMaterial = undefined;
    const topFaceRender = poolSlot.topFaceEntity.render;
    if (topFaceRender !== undefined) {
      topFaceRender.meshInstances = [
        new MeshInstance(sharedDiscardMeshes.topFaceMesh, undersideFaceMaterial),
      ];
    }
    if (poolSlot.isDoraFaceUp) {
      setWallTileFaceDownTransform(poolSlot);
    }
  }

  function setWallView(options: {
    readonly wallRemaining: number;
    readonly deadWallTileCount: number;
    readonly doraIndicatorTileIds: readonly TileId[];
    readonly doraIndicatorPerimeterStackIndices: readonly number[];
  }): void {
    const tilesStillInWall = options.wallRemaining + options.deadWallTileCount;
    const tilesDrawnFromLiveWall = WALL_SLOT_COUNT - tilesStillInWall;

    const doraTileIdByPerimeterStackIndex = new Map<number, TileId>();
    for (let index = 0; index < options.doraIndicatorTileIds.length; index += 1) {
      const perimeterStackIndex = options.doraIndicatorPerimeterStackIndices[index];
      const tileId = options.doraIndicatorTileIds[index];
      if (perimeterStackIndex !== undefined && tileId !== undefined) {
        doraTileIdByPerimeterStackIndex.set(perimeterStackIndex, tileId);
      }
    }

    for (const poolSlot of pool) {
      const drawOrderIndex = getWallSlotDrawOrderIndexFromBreak(
        poolSlot.canonicalDrawOrderIndex,
        wallBreakRotationOffset,
      );
      const isRemaining = isWallSlotRemaining(drawOrderIndex, tilesDrawnFromLiveWall);
      poolSlot.entity.enabled = isRemaining;

      if (!isRemaining) {
        clearDoraFace(poolSlot);
        continue;
      }

      const indexInRemaining = drawOrderIndex - tilesDrawnFromLiveWall;
      const isDeadWallDrawOrderSlot =
        options.deadWallTileCount > 0 &&
        indexInRemaining >= options.wallRemaining &&
        indexInRemaining < options.wallRemaining + options.deadWallTileCount;
      if (isDeadWallDrawOrderSlot) {
        setWallTileMaterialsDeadWallDebugTint(poolSlot.materials);
      } else {
        setWallTileMaterials(poolSlot.materials);
      }

      const perimeterStackIndex = getPerimeterStackIndexForWallSideStack(
        poolSlot.sideIndex,
        poolSlot.stackIndex,
      );
      const doraTileId =
        poolSlot.layerIndex === WallTileLayer.Top
          ? doraTileIdByPerimeterStackIndex.get(perimeterStackIndex)
          : undefined;

      if (doraTileId !== undefined) {
        setDoraFace(poolSlot, doraTileId);
      } else {
        clearDoraFace(poolSlot);
      }
    }
  }

  return { setWallBreak, setWallView };
}
