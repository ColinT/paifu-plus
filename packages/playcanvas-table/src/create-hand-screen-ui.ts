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
import type { TableHandTile } from './table-view-model.js';

/** Slight dim for tiles that cannot be discarded this turn (face stays full color). */
const HAND_TILE_NON_DISCARDABLE_OPACITY = 0.88;

/** One persistent slot in the hand row. Created once; every snapshot only mutates fields below. */
type HandScreenPoolSlot = {
  readonly handTileIndex: number;
  readonly slotEntity: Entity;
  readonly tileEntity: Entity;
  isActive: boolean;
  tileId: TileId | undefined;
  displayLabel: string;
  isDiscardable: boolean;
};

export type HandScreenUiSetup = {
  /** Grows the slot pool to at least {@link handSlotPoolSize}; never shrinks. */
  readonly ensureHandSlotPoolCapacity: (handSlotPoolSize: number) => void;
  readonly setHandTiles: (handTiles: readonly TableHandTile[], normalHandSize: number) => void;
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
      displayLabel: '',
      isDiscardable: false,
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
        if (!poolSlot.isActive || !poolSlot.isDiscardable || poolSlot.tileId === undefined) {
          return;
        }
        handlers.onDiscardTileId(poolSlot.tileId);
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
   * Applies the sprite for a pool slot's current `tileId`, synchronously if already cached.
   * If not yet loaded, kicks off a background load and patches the texture in place once it
   * resolves, guarded against the slot having since been reassigned to a different tile.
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
    const cachedTexture = tileTextureCache.getLoadedHandSprite(tileId);
    if (cachedTexture !== undefined) {
      tileElement.texture = cachedTexture;
      return;
    }
    void tileTextureCache.ensureHandSpriteLoaded(tileId, poolSlot.displayLabel).then((texture) => {
      if (poolSlot.tileId !== tileId) {
        // This slot has since been reassigned to a different tile; do not stomp it.
        return;
      }
      const latestTileElement = poolSlot.tileEntity.element;
      if (latestTileElement !== undefined) {
        latestTileElement.texture = texture;
      }
    });
  };

  const setHandTiles = (handTiles: readonly TableHandTile[], normalHandSize: number): void => {
    const centerPositionsPx = getHandUiSlotCenterPositionsPx(handTiles, normalHandSize);
    handTiles.forEach((handTile, index) => {
      const poolSlot = pool[index];
      if (poolSlot === undefined) {
        return;
      }
      poolSlot.isActive = true;
      poolSlot.tileId = handTile.tileId;
      poolSlot.displayLabel = handTile.displayLabel;
      poolSlot.isDiscardable = handTile.isDiscardable;
      poolSlot.slotEntity.enabled = true;
      poolSlot.slotEntity.setLocalPosition(
        centerPositionsPx[index] ?? 0,
        HAND_UI_SLOT_BOTTOM_PADDING_PX,
        0,
      );
      const tileElement = poolSlot.tileEntity.element;
      if (tileElement !== undefined) {
        tileElement.opacity = handTile.isDiscardable ? 1 : HAND_TILE_NON_DISCARDABLE_OPACITY;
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
      const isHovered = poolSlot.handTileIndex === hoveredHandTileIndex;
      const lift = isHovered ? HAND_UI_HOVER_LIFT_PX : 0;
      poolSlot.tileEntity.setLocalPosition(0, lift, 0);
      const tileElement = poolSlot.tileEntity.element;
      if (tileElement !== undefined) {
        tileElement.drawOrder = isHovered ? 1000 + poolSlot.handTileIndex : poolSlot.handTileIndex;
      }
    }
    screenEntity.screen?.syncDrawOrder();
  };

  function setHandUiAppearance(): void {
    const tuning = getTableLightingTuningValues();
    const tint = new Color(tuning.handUiTintRed, tuning.handUiTintGreen, tuning.handUiTintBlue);
    for (const poolSlot of pool) {
      const tileElement = poolSlot.tileEntity.element;
      if (tileElement === undefined) {
        continue;
      }
      tileElement.color = tint;
      const baseOpacity = poolSlot.isDiscardable ? 1 : HAND_TILE_NON_DISCARDABLE_OPACITY;
      tileElement.opacity = baseOpacity * tuning.handUiOpacity;
    }
  }

  return {
    ensureHandSlotPoolCapacity,
    setHandTiles,
    updateHover,
    setHandUiAppearance,
  };
}
