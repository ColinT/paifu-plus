import { Entity, MeshInstance, StandardMaterial, Vec3 } from 'playcanvas';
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

/** Whether a pool slot currently renders a meld tile or sits inactive (pool slots are reused). */
enum OpenMeldPoolSlotAssignmentKind {
  Empty = 'empty',
  Assigned = 'assigned',
}

type OpenMeldPoolSlotAssignment =
  | { readonly kind: OpenMeldPoolSlotAssignmentKind.Empty }
  | {
      readonly kind: OpenMeldPoolSlotAssignmentKind.Assigned;
      readonly tileId: TileId;
      readonly isTsumogiri: boolean;
      readonly faceMaterial: StandardMaterial;
    };

type OpenMeldPoolSlot = {
  readonly seatIndex: number;
  readonly meldIndex: number;
  readonly tileIndex: number;
  readonly entity: Entity;
  readonly topFaceEntity: Entity;
  readonly bodyMaterials: DiscardPondTileBodyMaterials;
  assignment: OpenMeldPoolSlotAssignment;
};

export type TableSeatOpenMeldsSetup = {
  /** Updates every seat's open melds in one pass (not one seat — see `seats`). */
  readonly setAllSeatsOpenMelds: (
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
      assignment: { kind: OpenMeldPoolSlotAssignmentKind.Empty },
    };
    pool.push(poolSlot);
    return poolSlot;
  }

  /** Destroys any material the slot currently owns and marks it inactive. */
  function clearPoolSlot(poolSlot: OpenMeldPoolSlot): void {
    if (poolSlot.assignment.kind === OpenMeldPoolSlotAssignmentKind.Assigned) {
      poolSlot.assignment.faceMaterial.destroy();
    }
    poolSlot.entity.enabled = false;
    poolSlot.assignment = { kind: OpenMeldPoolSlotAssignmentKind.Empty };
  }

  /** All tile textures are preloaded before any view model is applied — see createTableScene. */
  function assignTileToPoolSlot(
    poolSlot: OpenMeldPoolSlot,
    tileId: TileId,
    isTsumogiri: boolean,
  ): void {
    if (poolSlot.assignment.kind === OpenMeldPoolSlotAssignmentKind.Assigned) {
      poolSlot.assignment.faceMaterial.destroy();
    }
    const texture = tileTextureCache.getLoadedTileFace(tileId);
    if (texture === undefined) {
      throw new Error(`open meld tile texture for "${tileId}" was not preloaded`);
    }
    const faceMaterial = createDiscardPondTileFaceMaterial(texture, isTsumogiri);
    const meshInstance = new MeshInstance(sharedDiscardMeshes.topFaceMesh, faceMaterial);
    const topFaceRender = poolSlot.topFaceEntity.render;
    if (topFaceRender !== undefined) {
      topFaceRender.meshInstances = [meshInstance];
    }
    poolSlot.assignment = {
      kind: OpenMeldPoolSlotAssignmentKind.Assigned,
      tileId,
      isTsumogiri,
      faceMaterial,
    };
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

  function setAllSeatsOpenMelds(
    seats: readonly TableSeatView[],
    selfCompassSeatIndex: number,
    selfHandTileCount: number,
    normalHandSize: number,
  ): void {
    seats.forEach((seat, seatIndex) => {
      if (!seat.isOccupied) {
        for (const poolSlot of pool) {
          if (poolSlot.seatIndex === seatIndex) {
            clearPoolSlot(poolSlot);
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
          assignTileToPoolSlot(poolSlot, meldTile.tileId, meldTile.isTsumogiri);
        });
      });
      for (const poolSlot of pool) {
        if (poolSlot.seatIndex !== seatIndex) {
          continue;
        }
        if (poolSlot.meldIndex >= openMelds.length) {
          clearPoolSlot(poolSlot);
          continue;
        }
        const meld = openMelds[poolSlot.meldIndex];
        if (meld === undefined || poolSlot.tileIndex >= meld.tiles.length) {
          clearPoolSlot(poolSlot);
        }
      }
    });
  }

  return { setAllSeatsOpenMelds };
}
