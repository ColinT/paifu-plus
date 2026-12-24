import {
  type AppBase,
  Color,
  ELEMENTTYPE_GROUP,
  ELEMENTTYPE_IMAGE,
  ElementComponent,
  Entity,
  FITMODE_STRETCH,
  SCALEMODE_BLEND,
  Vec2,
  Vec3,
  Vec4,
} from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import {
  HAND_UI_HOVER_LIFT_PX,
  HAND_UI_REFERENCE_HEIGHT_PX,
  HAND_UI_REFERENCE_WIDTH_PX,
  HAND_UI_SLOT_BOTTOM_PADDING_PX,
  HAND_UI_SLOT_WIDTH_PX,
  HAND_UI_TILE_DISPLAY_WIDTH_PX,
  HAND_UI_TILE_FACE_HEIGHT_PX,
  getHandUiSlotCenterPositionsPx,
} from './hand-screen-ui-dimensions.js';
import { PlayCanvasEntityComponentName } from './playcanvas-entity-component-name.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import { getTableLightingTuningValues } from './hand-tile-materials.js';
import { getTableDiscardAlignmentTuningValues } from './table-discard-alignment-tuning.js';
import type { TableHandTile } from './table-view-model.js';
import type { TileMoveAnimator } from './tile-move-animator.js';

/** A newly drawn hand tile flies in from further along the player's right over this long. */
const HAND_UI_DRAWN_TILE_FLY_IN_DURATION_SECONDS = 0.35;
/** Starting offset (screen px, further player-right) for a newly drawn hand tile's fly-in. */
const HAND_UI_DRAWN_TILE_FLY_IN_OFFSET_PX = 140;

/** One persistent slot in the hand row. Created once; every snapshot only mutates fields below. */
type HandScreenPoolSlot = {
  readonly handTileIndex: number;
  readonly slotEntity: Entity;
  readonly tileEntity: Entity;
  isActive: boolean;
  tileId: TileId | undefined;
};

export type HandScreenUiSetup = {
  /** Grows the slot pool to at least {@link handSlotPoolSize}; never shrinks. */
  readonly ensureHandSlotPoolCapacity: (handSlotPoolSize: number) => void;
  readonly setHandTiles: (
    handTiles: readonly TableHandTile[],
    normalHandSize: number,
    legalDiscardTileIds: readonly TileId[],
    isRiichiArmed: boolean,
  ) => void;
  readonly updateHover: (hoveredHandTileIndex: number | undefined) => void;
  readonly setHandUiAppearance: () => void;
};

export type HandScreenUiHandlers = {
  readonly onDiscardTileId: (tileId: TileId) => void;
  readonly onHoverHandTileIndex: (handTileIndex: number | undefined) => void;
};

export function createHandScreenUi(
  application: AppBase,
  tileTextureCache: PaifuTileTextureCache,
  handlers: HandScreenUiHandlers,
  tileMoveAnimator: TileMoveAnimator,
): HandScreenUiSetup {
  const screenEntity = new Entity('hand-screen');
  screenEntity.addComponent(PlayCanvasEntityComponentName.Screen, {
    screenSpace: true,
    referenceResolution: new Vec2(HAND_UI_REFERENCE_WIDTH_PX, HAND_UI_REFERENCE_HEIGHT_PX),
    scaleMode: SCALEMODE_BLEND,
    scaleBlend: 0.5,
    priority: 0,
  });
  application.root.addChild(screenEntity);

  let legalDiscardTiles = new Set<TileId>();
  let isRiichiArmedForHandSelection = false;

  function isHandTileSelectableForCurrentDiscard(tileId: TileId): boolean {
    return legalDiscardTiles.has(tileId);
  }

  function isHandDiscardSelectionActive(): boolean {
    return isRiichiArmedForHandSelection || legalDiscardTiles.size > 0;
  }

  const createPoolSlot = (handTileIndex: number): HandScreenPoolSlot => {
    const slotEntity = new Entity(`hand-slot-${handTileIndex}`);
    slotEntity.addComponent(PlayCanvasEntityComponentName.Element, {
      type: ELEMENTTYPE_GROUP,
      anchor: new Vec4(0.5, 0, 0.5, 0),
      pivot: new Vec2(0.5, 0),
      width: HAND_UI_SLOT_WIDTH_PX,
      height: HAND_UI_TILE_FACE_HEIGHT_PX + HAND_UI_HOVER_LIFT_PX,
      useInput: true,
    });
    slotEntity.enabled = false;
    screenEntity.addChild(slotEntity);

    const tileEntity = new Entity(`hand-tile-${handTileIndex}`);
    tileEntity.addComponent(PlayCanvasEntityComponentName.Element, {
      type: ELEMENTTYPE_IMAGE,
      anchor: new Vec4(0.5, 0, 0.5, 0),
      pivot: new Vec2(0.5, 0),
      width: HAND_UI_TILE_DISPLAY_WIDTH_PX,
      height: HAND_UI_TILE_FACE_HEIGHT_PX,
      fitMode: FITMODE_STRETCH,
      color: Color.WHITE,
      useInput: false,
    });
    slotEntity.addChild(tileEntity);

    const poolSlot: HandScreenPoolSlot = {
      handTileIndex,
      slotEntity,
      tileEntity,
      isActive: false,
      tileId: undefined,
    };

    const slotElement = slotEntity.element;
    if (slotElement !== undefined) {
      slotElement.on(ElementComponent.EVENT_MOUSEENTER, () => {
        if (!poolSlot.isActive) {
          return;
        }
        handlers.onHoverHandTileIndex(poolSlot.handTileIndex);
      });
      slotElement.on(ElementComponent.EVENT_MOUSELEAVE, () => {
        handlers.onHoverHandTileIndex(undefined);
      });
      slotElement.on(ElementComponent.EVENT_MOUSEDOWN, () => {
        const tileId = poolSlot.tileId;
        if (
          !poolSlot.isActive ||
          tileId === undefined ||
          !isHandTileSelectableForCurrentDiscard(tileId)
        ) {
          return;
        }
        handlers.onDiscardTileId(tileId);
      });
    }

    return poolSlot;
  };

  const pool: HandScreenPoolSlot[] = [];

  const ensureHandSlotPoolCapacity = (handSlotPoolSize: number): void => {
    while (pool.length < handSlotPoolSize) {
      pool.push(createPoolSlot(pool.length));
    }
  };

  /**
   * Applies the sprite for a pool slot's current `tileId`. All tile textures are preloaded before
   * any view model is applied — see createTableScene — so this is always a synchronous cache hit.
   */
  const applyTileTexture = (poolSlot: HandScreenPoolSlot): void => {
    const tileId = poolSlot.tileId;
    if (tileId === undefined) {
      return;
    }
    const tileElement = poolSlot.tileEntity.element;
    if (tileElement === undefined) {
      return;
    }
    tileElement.texture = tileTextureCache.getLoadedHandSprite(tileId);
  };

  const setHandTiles = (
    handTiles: readonly TableHandTile[],
    normalHandSize: number,
    legalDiscardTileIds: readonly TileId[],
    isRiichiArmed: boolean,
  ): void => {
    legalDiscardTiles = new Set(legalDiscardTileIds);
    isRiichiArmedForHandSelection = isRiichiArmed;
    const centerPositionsPx = getHandUiSlotCenterPositionsPx(handTiles, normalHandSize);
    handTiles.forEach((handTile, index) => {
      const poolSlot = pool[index];
      if (poolSlot === undefined) {
        return;
      }
      const wasAlreadyActive = poolSlot.isActive;
      poolSlot.isActive = true;
      poolSlot.tileId = handTile.tileId;
      poolSlot.slotEntity.enabled = true;
      poolSlot.slotEntity.setLocalPosition(
        centerPositionsPx[index] ?? 0,
        HAND_UI_SLOT_BOTTOM_PADDING_PX,
        0,
      );
      if (!wasAlreadyActive) {
        const finalPosition = poolSlot.slotEntity.getLocalPosition();
        tileMoveAnimator.animateEntityIn(
          poolSlot.slotEntity,
          new Vec3(
            finalPosition.x + HAND_UI_DRAWN_TILE_FLY_IN_OFFSET_PX,
            finalPosition.y,
            finalPosition.z,
          ),
          HAND_UI_DRAWN_TILE_FLY_IN_DURATION_SECONDS,
        );
      }
      applyTileTexture(poolSlot);
    });
    for (let index = handTiles.length; index < pool.length; index++) {
      const poolSlot = pool[index];
      if (poolSlot === undefined) {
        continue;
      }
      poolSlot.isActive = false;
      poolSlot.tileId = undefined;
      poolSlot.slotEntity.enabled = false;
    }
    setHandUiAppearance();
    screenEntity.screen?.syncDrawOrder();
  };

  const updateHover = (hoveredHandTileIndex: number | undefined): void => {
    for (const poolSlot of pool) {
      if (!poolSlot.isActive) {
        continue;
      }
      const tileId = poolSlot.tileId;
      const isHovered =
        poolSlot.handTileIndex === hoveredHandTileIndex &&
        tileId !== undefined &&
        (!isHandDiscardSelectionActive() || isHandTileSelectableForCurrentDiscard(tileId));
      let lift: number;
      if (isHovered) {
        lift = HAND_UI_HOVER_LIFT_PX;
      } else {
        lift = 0;
      }
      poolSlot.tileEntity.setLocalPosition(0, lift, 0);
      const tileElement = poolSlot.tileEntity.element;
      if (tileElement !== undefined) {
        if (isHovered) {
          tileElement.drawOrder = 1000 + poolSlot.handTileIndex;
        } else {
          tileElement.drawOrder = poolSlot.handTileIndex;
        }
      }
    }
    screenEntity.screen?.syncDrawOrder();
  };

  function setHandUiAppearance(): void {
    const tuning = getTableLightingTuningValues();
    const baseTint = new Color(tuning.handUiTintRed, tuning.handUiTintGreen, tuning.handUiTintBlue);
    const isDiscardSelectionActive = isHandDiscardSelectionActive();
    const nonDiscardableTintGain = getTableDiscardAlignmentTuningValues().tsumogiriFaceEmissiveGain;
    for (const poolSlot of pool) {
      const tileElement = poolSlot.tileEntity.element;
      if (tileElement === undefined) {
        continue;
      }
      let tint = baseTint;
      const tileId = poolSlot.tileId;
      if (
        isDiscardSelectionActive &&
        poolSlot.isActive &&
        tileId !== undefined &&
        !isHandTileSelectableForCurrentDiscard(tileId)
      ) {
        tint = new Color(
          baseTint.r * nonDiscardableTintGain,
          baseTint.g * nonDiscardableTintGain,
          baseTint.b * nonDiscardableTintGain,
        );
      }
      tileElement.color = tint;
      tileElement.opacity = tuning.handUiOpacity;
    }
  }

  return {
    ensureHandSlotPoolCapacity,
    setHandTiles,
    updateHover,
    setHandUiAppearance,
  };
}
