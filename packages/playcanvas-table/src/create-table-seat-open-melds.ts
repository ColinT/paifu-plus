import { Entity, StandardMaterial, Vec3 } from 'playcanvas';
import { OriginalSeat, type TileId } from '@paifu/game-protocol';
import {
  applyDiscardPondTileFaceDownCaramelUpRender,
  applyDiscardPondTileFaceUpOnFeltRender,
} from './apply-discard-pond-tile-felt-render.js';
import {
  createDiscardPondTile3D,
  type SharedDiscardPondTileMeshes,
} from './create-discard-pond-tile-3d.js';
import {
  createDiscardPondTileFaceMaterial,
  createHandTileTopCreamMaterial,
  createTsumogiriDiscardPondTileFaceMaterial,
} from './hand-tile-materials.js';
import {
  setDiscardPondTileBodyMaterials,
  setTsumogiriDiscardPondTileBodyMaterials,
} from './discard-pond-tile-body-materials.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import {
  getOpenMeldCaramelUpTileLocalPosition,
  getOpenMeldTileLocalEulerAnglesForSeat,
  getOpenMeldTileLocalPosition,
} from './open-meld-placement.js';
import { getNormalHandSizeForRulesetId } from '@paifu/rulesets';
import { getCompassSeatWorldPosition } from './table-world-layout.js';
import {
  TableOpenMeldTileFace,
  type TableOpenMeld,
  type TableOpenMeldTile,
  type TableSeatView,
} from './table-view-model.js';
import type { DiscardPondTileBodyMaterials } from './discard-pond-tile-body-materials.js';
import { createWallTileMaterials } from './set-wall-tile-materials.js';
import { getWallTileLocalEulerAngles } from './wall-placement.js';

/** Whether a pool slot currently renders a meld tile or sits inactive (pool slots are reused). */
enum OpenMeldPoolSlotAssignmentKind {
  Empty = 'empty',
  Assigned = 'assigned',
}

type OpenMeldPoolSlotAssignment =
  | { readonly kind: OpenMeldPoolSlotAssignmentKind.Empty }
  | {
      readonly kind: OpenMeldPoolSlotAssignmentKind.Assigned;
      readonly ownedFaceMaterial: StandardMaterial | undefined;
    };

type OpenMeldPoolSlot = {
  readonly originalSeat: OriginalSeat;
  readonly meldIndex: number;
  readonly tileIndex: number;
  readonly entity: Entity;
  readonly bodyEntity: Entity;
  readonly topFaceEntity: Entity;
  readonly bodyMaterials: DiscardPondTileBodyMaterials;
  assignment: OpenMeldPoolSlotAssignment;
};

function isCaramelSideFacingUpMeldTile(
  meldTile: TableOpenMeldTile,
): meldTile is Extract<TableOpenMeldTile, { face: TableOpenMeldTileFace.HiddenCaramelUp }> {
  return meldTile.face === TableOpenMeldTileFace.HiddenCaramelUp;
}
function getOwnedFaceMaterialForMeldTile(
  tileTextureCache: PaifuTileTextureCache,
  meldTile: TableOpenMeldTile,
): StandardMaterial | undefined {
  switch (meldTile.face) {
    case TableOpenMeldTileFace.HiddenCaramelUp:
      return undefined;
    case TableOpenMeldTileFace.HiddenCream:
      return createHandTileTopCreamMaterial();
    case TableOpenMeldTileFace.Shown:
      return getShownMeldTileFaceMaterial(tileTextureCache, meldTile);
  }
}

function getShownMeldTileFaceMaterial(
  tileTextureCache: PaifuTileTextureCache,
  meldTile: Extract<TableOpenMeldTile, { tileId: TileId }>,
): StandardMaterial {
  if (meldTile.isTsumogiri) {
    return createTsumogiriDiscardPondTileFaceMaterial(
      tileTextureCache.getLoadedTileFace(meldTile.tileId),
    );
  }
  return createDiscardPondTileFaceMaterial(tileTextureCache.getLoadedTileFace(meldTile.tileId));
}

export type TableSeatOpenMeldsSetup = {
  /** Updates every seat's open melds in one pass (not one seat — see `seats`). */
  readonly setAllSeatsOpenMelds: (seats: readonly TableSeatView[], rulesetId: string) => void;
  /** Read-only pool slot lookup for {@link setLatestDiscardIndicatorAnchor}. */
  readonly getOpenMeldPoolSlotEntity: (
    originalSeat: OriginalSeat,
    meldIndex: number,
    tileIndex: number,
  ) => Entity | undefined;
};

export function createTableSeatOpenMelds(
  tileTextureCache: PaifuTileTextureCache,
  getSeatAnchor: (originalSeat: OriginalSeat) => Entity,
  sharedDiscardMeshes: SharedDiscardPondTileMeshes,
): TableSeatOpenMeldsSetup {
  const pool: OpenMeldPoolSlot[] = [];
  const faceDownCaramelUpMaterials = createWallTileMaterials();

  function ensurePoolSlot(
    originalSeat: OriginalSeat,
    meldIndex: number,
    tileIndex: number,
  ): OpenMeldPoolSlot {
    const existing = pool.find(
      (slot) =>
        slot.originalSeat === originalSeat &&
        slot.meldIndex === meldIndex &&
        slot.tileIndex === tileIndex,
    );
    if (existing !== undefined) {
      return existing;
    }
    const build = createDiscardPondTile3D(sharedDiscardMeshes);
    build.root.enabled = false;
    build.root.name = `open-meld-${originalSeat}-${meldIndex}-${tileIndex}`;
    getSeatAnchor(originalSeat).addChild(build.root);
    setDiscardPondTileBodyMaterials(build.bodyMaterials);
    const poolSlot: OpenMeldPoolSlot = {
      originalSeat,
      meldIndex,
      tileIndex,
      entity: build.root,
      bodyEntity: build.bodyEntity,
      topFaceEntity: build.topFaceEntity,
      bodyMaterials: build.bodyMaterials,
      assignment: { kind: OpenMeldPoolSlotAssignmentKind.Empty },
    };
    pool.push(poolSlot);
    return poolSlot;
  }

  /** Destroys any material the slot currently owns and marks it inactive. */
  function clearPoolSlot(poolSlot: OpenMeldPoolSlot): void {
    if (
      poolSlot.assignment.kind === OpenMeldPoolSlotAssignmentKind.Assigned &&
      poolSlot.assignment.ownedFaceMaterial !== undefined
    ) {
      poolSlot.assignment.ownedFaceMaterial.destroy();
    }
    poolSlot.entity.enabled = false;
    poolSlot.assignment = { kind: OpenMeldPoolSlotAssignmentKind.Empty };
  }

  /** All tile textures are preloaded before any view model is applied — see createTableScene. */
  function assignTileToPoolSlot(poolSlot: OpenMeldPoolSlot, meldTile: TableOpenMeldTile): void {
    if (
      poolSlot.assignment.kind === OpenMeldPoolSlotAssignmentKind.Assigned &&
      poolSlot.assignment.ownedFaceMaterial !== undefined
    ) {
      poolSlot.assignment.ownedFaceMaterial.destroy();
    }
    const ownedFaceMaterial = getOwnedFaceMaterialForMeldTile(tileTextureCache, meldTile);
    if (isCaramelSideFacingUpMeldTile(meldTile)) {
      applyDiscardPondTileFaceDownCaramelUpRender(
        poolSlot.bodyEntity,
        poolSlot.topFaceEntity,
        sharedDiscardMeshes,
        faceDownCaramelUpMaterials,
      );
    } else {
      if (meldTile.face === TableOpenMeldTileFace.Shown && meldTile.isTsumogiri) {
        setTsumogiriDiscardPondTileBodyMaterials(poolSlot.bodyMaterials);
      } else {
        setDiscardPondTileBodyMaterials(poolSlot.bodyMaterials);
      }
      if (ownedFaceMaterial === undefined) {
        throw new Error('open meld tile missing face material for face-up-on-felt render');
      }
      applyDiscardPondTileFaceUpOnFeltRender(
        poolSlot.bodyEntity,
        poolSlot.topFaceEntity,
        sharedDiscardMeshes,
        poolSlot.bodyMaterials,
        ownedFaceMaterial,
      );
    }
    poolSlot.assignment = {
      kind: OpenMeldPoolSlotAssignmentKind.Assigned,
      ownedFaceMaterial,
    };
  }

  function setMeldTransform(
    poolSlot: OpenMeldPoolSlot,
    meld: TableOpenMeld,
    tileIndex: number,
    earlierCalledMeldsInSeat: readonly TableOpenMeld[],
    originalSeat: OriginalSeat,
    seatPosition: Vec3,
    normalHandSize: number,
    meldTile: TableOpenMeldTile,
  ): void {
    const localPosition = isCaramelSideFacingUpMeldTile(meldTile)
      ? getOpenMeldCaramelUpTileLocalPosition(
          seatPosition,
          originalSeat,
          meld,
          tileIndex,
          earlierCalledMeldsInSeat,
          normalHandSize,
        )
      : getOpenMeldTileLocalPosition(
          seatPosition,
          originalSeat,
          meld,
          tileIndex,
          earlierCalledMeldsInSeat,
          normalHandSize,
        );
    poolSlot.entity.setLocalPosition(localPosition);
    const euler = isCaramelSideFacingUpMeldTile(meldTile)
      ? getWallTileLocalEulerAngles(seatPosition)
      : getOpenMeldTileLocalEulerAnglesForSeat(seatPosition, meldTile.orientation);
    poolSlot.entity.setLocalEulerAngles(euler.x, euler.y, euler.z);
  }

  function setAllSeatsOpenMelds(seats: readonly TableSeatView[], rulesetId: string): void {
    const normalHandSize = getNormalHandSizeForRulesetId(rulesetId);
    seats.forEach((seat) => {
      const originalSeat = seat.originalSeat;
      if (!seat.isOccupied) {
        for (const poolSlot of pool) {
          if (poolSlot.originalSeat === originalSeat) {
            clearPoolSlot(poolSlot);
          }
        }
        return;
      }
      const openMelds = seat.openMelds;
      const seatPosition = getCompassSeatWorldPosition(originalSeat);
      openMelds.forEach((meld, meldIndex) => {
        // The first-called meld's outer edge sits fixed at the table corner and stays there for
        // the rest of the hand; each later meld fills the space between it and the hand row, one
        // span closer in, beyond the span of every meld called before it — see
        // getOpenMeldSetStartAlongPlayerRight. The corner position never depends on how many
        // melds this seat has, so the first-called meld never shifts as new melds are called.
        const earlierCalledMeldsInSeat = openMelds.slice(0, meldIndex);
        meld.tiles.forEach((meldTile, tileIndex) => {
          const poolSlot = ensurePoolSlot(originalSeat, meldIndex, tileIndex);
          poolSlot.entity.enabled = true;
          setMeldTransform(
            poolSlot,
            meld,
            tileIndex,
            earlierCalledMeldsInSeat,
            originalSeat,
            seatPosition,
            normalHandSize,
            meldTile,
          );
          assignTileToPoolSlot(poolSlot, meldTile);
        });
      });
      for (const poolSlot of pool) {
        if (poolSlot.originalSeat !== originalSeat) {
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

  function getOpenMeldPoolSlotEntity(
    originalSeat: OriginalSeat,
    meldIndex: number,
    tileIndex: number,
  ): Entity | undefined {
    return pool.find(
      (slot) =>
        slot.originalSeat === originalSeat &&
        slot.meldIndex === meldIndex &&
        slot.tileIndex === tileIndex,
    )?.entity;
  }

  return { setAllSeatsOpenMelds, getOpenMeldPoolSlotEntity };
}
