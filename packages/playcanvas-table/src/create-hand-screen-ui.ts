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
  getHandUiSlotCenterPositionsPx,
} from './hand-screen-ui-dimensions.js';
import {
  HAND_TILE_SPRITE_TOP_LIP_PX,
  type PaifuTileTextureCache,
} from './paifu-tile-texture-cache.js';
import type { TableHandTile } from './table-view-model.js';

const HAND_TILE_FACE_SPRITE_HEIGHT_PX =
  (HAND_UI_TILE_DISPLAY_WIDTH_PX * (400 + HAND_TILE_SPRITE_TOP_LIP_PX)) / 300;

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

export type HandLayoutDebugSlot = {
  readonly handTileIndex: number;
  readonly slotWorldPosition: { readonly x: number; readonly y: number; readonly z: number };
  readonly tileLocalPosition: { readonly x: number; readonly y: number; readonly z: number };
  readonly tileWorldPosition: { readonly x: number; readonly y: number; readonly z: number };
  /** Canvas-CSS-pixel center of the tile's hit area, for input debugging/repro. */
  readonly tileCanvasCenterPx: { readonly x: number; readonly y: number };
  readonly isDiscardable: boolean;
};

export type HandScreenUiSetup = {
  /** Grows the slot pool to at least {@link handSlotPoolSize}; never shrinks. */
  readonly ensureHandSlotPoolCapacity: (handSlotPoolSize: number) => void;
  readonly setHandTiles: (handTiles: readonly TableHandTile[]) => void;
  readonly updateHover: (hoveredHandTileIndex: number | undefined, freezeTileLift: boolean) => void;
  readonly getHandLayoutDebug: (hoveredHandTileIndex: number | undefined) => {
    readonly hoveredHandTileIndex: number | undefined;
    readonly slots: readonly HandLayoutDebugSlot[];
  };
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
  screenEntity.addComponent('screen', {
    screenSpace: true,
    referenceResolution: new Vec2(HAND_UI_REFERENCE_WIDTH_PX, HAND_UI_REFERENCE_HEIGHT_PX),
    scaleMode: SCALEMODE_BLEND,
    scaleBlend: 0.5,
    priority: 0,
  });
  application.root.addChild(screenEntity);

  const createPoolSlot = (handTileIndex: number): HandScreenPoolSlot => {
    const slotEntity = new Entity(`hand-slot-${handTileIndex}`);
    slotEntity.addComponent('element', {
      type: ELEMENTTYPE_GROUP,
      anchor: new Vec4(0.5, 0, 0.5, 0),
      pivot: new Vec2(0.5, 0),
      width: HAND_UI_SLOT_WIDTH_PX,
      height: HAND_TILE_FACE_SPRITE_HEIGHT_PX + HAND_UI_HOVER_LIFT_PX,
      useInput: true,
    });
    slotEntity.enabled = false;
    screenEntity.addChild(slotEntity);

    const tileEntity = new Entity(`hand-tile-${handTileIndex}`);
    tileEntity.addComponent('element', {
      type: ELEMENTTYPE_IMAGE,
      anchor: new Vec4(0.5, 0, 0.5, 0),
      pivot: new Vec2(0.5, 0),
      width: HAND_UI_TILE_DISPLAY_WIDTH_PX,
      height: HAND_TILE_FACE_SPRITE_HEIGHT_PX,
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

  const setHandTiles = (handTiles: readonly TableHandTile[]): void => {
    const centerPositionsPx = getHandUiSlotCenterPositionsPx(handTiles);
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
    screenEntity.screen?.syncDrawOrder();
  };

  const updateHover = (hoveredHandTileIndex: number | undefined, freezeTileLift: boolean): void => {
    for (const poolSlot of pool) {
      if (!poolSlot.isActive) {
        continue;
      }
      const isHovered = poolSlot.handTileIndex === hoveredHandTileIndex;
      const lift = freezeTileLift || !isHovered ? 0 : HAND_UI_HOVER_LIFT_PX;
      poolSlot.tileEntity.setLocalPosition(0, lift, 0);
      const tileElement = poolSlot.tileEntity.element;
      if (tileElement !== undefined) {
        tileElement.drawOrder = isHovered ? 1000 + poolSlot.handTileIndex : poolSlot.handTileIndex;
      }
    }
    screenEntity.screen?.syncDrawOrder();
  };

  const getHandLayoutDebug = (hoveredHandTileIndex: number | undefined) => ({
    hoveredHandTileIndex,
    slots: pool
      .filter((poolSlot) => poolSlot.isActive)
      .map((poolSlot) => {
        const slotWorld = poolSlot.slotEntity.getPosition();
        const tileLocal = poolSlot.tileEntity.getLocalPosition();
        const tileWorld = poolSlot.tileEntity.getPosition();
        const tileElement = poolSlot.tileEntity.element;
        const canvasCorners = tileElement?.canvasCorners ?? [];
        const canvasCenterX =
          canvasCorners.length === 4 ? (canvasCorners[0].x + canvasCorners[2].x) / 2 : 0;
        const canvasCenterY =
          canvasCorners.length === 4 ? (canvasCorners[0].y + canvasCorners[2].y) / 2 : 0;
        return {
          handTileIndex: poolSlot.handTileIndex,
          slotWorldPosition: { x: slotWorld.x, y: slotWorld.y, z: slotWorld.z },
          tileLocalPosition: { x: tileLocal.x, y: tileLocal.y, z: tileLocal.z },
          tileWorldPosition: { x: tileWorld.x, y: tileWorld.y, z: tileWorld.z },
          tileCanvasCenterPx: { x: canvasCenterX, y: canvasCenterY },
          isDiscardable: poolSlot.isDiscardable,
        };
      }),
  });

  return {
    ensureHandSlotPoolCapacity,
    setHandTiles,
    updateHover,
    getHandLayoutDebug,
  };
}
