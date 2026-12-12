import { Entity, type Texture, Vec3 } from 'playcanvas';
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
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  getSeatHandTileLocalEulerAnglesForSeat,
  getSeatHandTileLocalPosition,
} from './seat-hand-placement.js';
import { getCompassSeatWorldPosition } from './table-world-layout.js';
import type { TableSeatConcealedSlot } from './table-seat-concealed-slot.js';
import type { TableSeatView } from './table-view-model.js';

type SeatHandPoolSlot = {
  readonly originalSeat: OriginalSeat;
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
  getSeatAnchor: (originalSeat: OriginalSeat) => Entity,
  sharedHandMeshes: SharedSeatHandTileMeshes,
): TableSeatHandsSetup {
  const pool: SeatHandPoolSlot[] = [];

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
    setSeatHandTileTopFaceTexture(poolSlot.topFaceEntity, sharedHandMeshes, texture, false);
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

  function setHandTransform(
    poolSlot: SeatHandPoolSlot,
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    slotCount: number,
    isTsumoSlot: boolean,
    normalHandSize: number,
  ): void {
    poolSlot.entity.setLocalPosition(
      getSeatHandTileLocalPosition(
        seatPosition,
        originalSeat,
        poolSlot.slotIndex,
        slotCount,
        isTsumoSlot,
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
        return;
      }
      const concealedHand = seat.concealedHand;
      const slotCount = concealedHand.length;
      const isTsumoSlot = slotCount >= normalHandSize;
      const seatPosition = getCompassSeatWorldPosition(originalSeat);
      concealedHand.forEach((concealedSlot, slotIndex) => {
        const poolSlot = ensurePoolSlot(originalSeat, slotIndex);
        setConcealedSlotToPoolSlot(poolSlot, concealedSlot);
        poolSlot.entity.enabled = true;
        setHandTransform(
          poolSlot,
          originalSeat,
          seatPosition,
          slotCount,
          isTsumoSlot,
          normalHandSize,
        );
        syncSlotTexture(poolSlot);
      });
      for (const poolSlot of pool) {
        if (poolSlot.originalSeat === originalSeat && poolSlot.slotIndex >= slotCount) {
          poolSlot.entity.enabled = false;
          poolSlot.tileId = undefined;
          poolSlot.isHidden = true;
        }
      }
    });
  }

  return { setSeatHands };
}
