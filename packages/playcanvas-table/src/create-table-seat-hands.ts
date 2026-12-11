import { Entity, type Texture, Vec3 } from 'playcanvas';
import { ConcealedTileVisibility, type TileId } from '@paifu/game-protocol';
import { getNormalHandSizeForRulesetId } from '@paifu/rulesets';
import {
  createSeatHandTile3D,
  setSeatHandTileTopFaceHidden,
  setSeatHandTileTopFaceTexture,
  type SharedSeatHandTileMeshes,
} from './create-hand-tile-3d.js';
import {
  applySeatHandTileBodyMaterials,
  type SeatHandTileBodyMaterials,
} from './discard-pond-tile-body-materials.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  getSeatHandTileLocalEulerAnglesForSeat,
  getSeatHandTileLocalPosition,
} from './seat-hand-placement.js';
import { COMPASS_SEAT_WORLD_POSITIONS } from './table-world-layout.js';
import type { TableSeatConcealedSlot } from './table-seat-concealed-slot.js';
import type { TableSeatView } from './table-view-model.js';

type SeatHandPoolSlot = {
  readonly seatIndex: number;
  readonly slotIndex: number;
  readonly entity: Entity;
  readonly topFaceEntity: Entity;
  readonly bodyMaterials: SeatHandTileBodyMaterials;
  tileId: TileId | undefined;
  isHidden: boolean;
};

export type TableSeatHandsSetup = {
  readonly setSeatHands: (seats: readonly TableSeatView[], rulesetId: string) => void;
};

export function createTableSeatHands(
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (seatIndex: number) => Entity,
  sharedHandMeshes: SharedSeatHandTileMeshes,
): TableSeatHandsSetup {
  const pool: SeatHandPoolSlot[] = [];

  function getSeatPosition(seatIndex: number): Vec3 {
    return COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? COMPASS_SEAT_WORLD_POSITIONS[0]!;
  }

  function ensurePoolSlot(seatIndex: number, slotIndex: number): SeatHandPoolSlot {
    const existing = pool.find(
      (slot) => slot.seatIndex === seatIndex && slot.slotIndex === slotIndex,
    );
    if (existing !== undefined) {
      return existing;
    }
    const build = createSeatHandTile3D(sharedHandMeshes);
    build.root.enabled = false;
    build.root.name = `seat-hand-${seatIndex}-${slotIndex}`;
    getSeatAnchor(seatIndex).addChild(build.root);
    applySeatHandTileBodyMaterials(build.bodyMaterials);
    const poolSlot: SeatHandPoolSlot = {
      seatIndex,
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

  function applyHiddenFace(poolSlot: SeatHandPoolSlot): void {
    setSeatHandTileTopFaceHidden(poolSlot.topFaceEntity, sharedHandMeshes);
  }

  function applyTextureToSlot(poolSlot: SeatHandPoolSlot, texture: Texture): void {
    setSeatHandTileTopFaceTexture(poolSlot.topFaceEntity, sharedHandMeshes, texture, false);
  }

  /** All tile textures are preloaded before any view model is applied — see createTableScene. */
  function syncSlotTexture(poolSlot: SeatHandPoolSlot): void {
    if (poolSlot.isHidden) {
      applyHiddenFace(poolSlot);
      return;
    }
    const tileId = poolSlot.tileId;
    if (tileId === undefined) {
      return;
    }
    const texture = tileTextureCache.getLoadedHandSprite(tileId);
    if (texture === undefined) {
      throw new Error(`seat hand tile texture for "${tileId}" was not preloaded`);
    }
    applyTextureToSlot(poolSlot, texture);
  }

  function applyHandTransform(
    poolSlot: SeatHandPoolSlot,
    compassSeatIndex: number,
    seatPosition: Vec3,
    slotCount: number,
    isTsumoSlot: boolean,
    normalHandSize: number,
  ): void {
    poolSlot.entity.setLocalPosition(
      getSeatHandTileLocalPosition(
        seatPosition,
        compassSeatIndex,
        poolSlot.slotIndex,
        slotCount,
        isTsumoSlot,
        normalHandSize,
      ),
    );
    const euler = getSeatHandTileLocalEulerAnglesForSeat(seatPosition, compassSeatIndex);
    poolSlot.entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
  }

  function applyConcealedSlotToPoolSlot(
    poolSlot: SeatHandPoolSlot,
    concealedSlot: TableSeatConcealedSlot,
  ): void {
    if (concealedSlot.kind === ConcealedTileVisibility.Hidden) {
      poolSlot.isHidden = true;
      poolSlot.tileId = undefined;
      return;
    }
    poolSlot.isHidden = false;
    poolSlot.tileId = concealedSlot.tileId;
  }

  function setSeatHands(seats: readonly TableSeatView[], rulesetId: string): void {
    const normalHandSize = getNormalHandSizeForRulesetId(rulesetId);
    seats.forEach((seat, seatIndex) => {
      if (!seat.isOccupied || seat.isSelfSeat) {
        for (const poolSlot of pool) {
          if (poolSlot.seatIndex === seatIndex) {
            poolSlot.entity.enabled = false;
            poolSlot.tileId = undefined;
            poolSlot.isHidden = true;
          }
        }
        return;
      }
      const concealedHand = seat.concealedHand;
      const slotCount = concealedHand.length;
      const isTsumoSlot = slotCount >= normalHandSize;
      const seatPosition = getSeatPosition(seatIndex);
      concealedHand.forEach((concealedSlot, slotIndex) => {
        const poolSlot = ensurePoolSlot(seatIndex, slotIndex);
        applyConcealedSlotToPoolSlot(poolSlot, concealedSlot);
        poolSlot.entity.enabled = true;
        applyHandTransform(
          poolSlot,
          seatIndex,
          seatPosition,
          slotCount,
          isTsumoSlot,
          normalHandSize,
        );
        syncSlotTexture(poolSlot);
      });
      for (const poolSlot of pool) {
        if (poolSlot.seatIndex === seatIndex && poolSlot.slotIndex >= slotCount) {
          poolSlot.entity.enabled = false;
          poolSlot.tileId = undefined;
          poolSlot.isHidden = true;
        }
      }
    });
  }

  return { setSeatHands };
}
