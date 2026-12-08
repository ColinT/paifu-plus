import {
  type AppBase,
  Color,
  ELEMENTTYPE_GROUP,
  ELEMENTTYPE_IMAGE,
  Entity,
  FITMODE_STRETCH,
  ElementComponent,
  SCALEMODE_BLEND,
  Vec2,
  Vec4,
} from 'playcanvas';
import {
  HAND_UI_HOVER_LIFT_PX,
  HAND_UI_REFERENCE_HEIGHT_PX,
  HAND_UI_REFERENCE_WIDTH_PX,
  HAND_UI_SLOT_WIDTH_PX,
  HAND_UI_STRIP_FELT_COLOR_HEX,
  HAND_UI_STRIP_HEIGHT_PX,
  HAND_UI_TILE_DISPLAY_WIDTH_PX,
  getHandUiRowWidthPx,
  getHandUiSlotCenterPositionsPx,
} from './hand-screen-ui-dimensions.js';
import type { PaifuTileTextureCache } from './paifu-tile-texture-cache.js';
import type { TableHandTile } from './table-view-model.js';

const HAND_TILE_FACE_SPRITE_HEIGHT_PX = (HAND_UI_TILE_DISPLAY_WIDTH_PX * (400 + 38)) / 300;

/** Slight dim for tiles that cannot be discarded this turn (face stays full color). */
const HAND_TILE_NON_DISCARDABLE_OPACITY = 0.88;

export type HandScreenSlotRecord = {
  readonly slotEntity: Entity;
  readonly tileEntity: Entity;
  readonly handTileIndex: number;
  readonly tileId: TableHandTile['tileId'];
  readonly displayLabel: string;
  readonly isDiscardable: boolean;
};

export type HandLayoutDebugSlot = {
  readonly handTileIndex: number;
  readonly slotWorldPosition: { readonly x: number; readonly y: number; readonly z: number };
  readonly tileLocalPosition: { readonly x: number; readonly y: number; readonly z: number };
  readonly tileWorldPosition: { readonly x: number; readonly y: number; readonly z: number };
  readonly tileChildCount: number;
  readonly isDiscardable: boolean;
};

export type HandScreenUiSetup = {
  readonly screenEntity: Entity;
  readonly stripEntity: Entity;
  readonly rebuildHandRowAsync: (
    handTiles: readonly TableHandTile[],
  ) => Promise<HandScreenSlotRecord[]>;
  readonly updateHover: (
    slotRecords: readonly HandScreenSlotRecord[],
    hoveredHandTileIndex: number | undefined,
    freezeTileLift: boolean,
  ) => void;
  readonly setStripMagentaDebug: (enabled: boolean) => void;
  readonly getHandLayoutDebug: (
    slotRecords: readonly HandScreenSlotRecord[],
    hoveredHandTileIndex: number | undefined,
  ) => {
    readonly hoveredHandTileIndex: number | undefined;
    readonly slots: readonly HandLayoutDebugSlot[];
  };
};

function parseHexColor(hex: string): Color {
  const normalized = hex.replace('#', '');
  const red = parseInt(normalized.slice(0, 2), 16) / 255;
  const green = parseInt(normalized.slice(2, 4), 16) / 255;
  const blue = parseInt(normalized.slice(4, 6), 16) / 255;
  return new Color(red, green, blue);
}

export type HandScreenUiHandlers = {
  readonly onDiscardHandTileIndex: (handTileIndex: number) => void;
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

  const stripEntity = new Entity('hand-strip');
  stripEntity.addComponent('element', {
    type: ELEMENTTYPE_GROUP,
    anchor: new Vec4(0, 0, 1, 0),
    pivot: new Vec2(0.5, 0),
    width: HAND_UI_REFERENCE_WIDTH_PX,
    height: HAND_UI_STRIP_HEIGHT_PX,
    color: parseHexColor(HAND_UI_STRIP_FELT_COLOR_HEX),
  });
  screenEntity.addChild(stripEntity);

  const rowRootEntity = new Entity('hand-row');
  rowRootEntity.addComponent('element', {
    type: ELEMENTTYPE_GROUP,
    anchor: new Vec4(0.5, 0, 0.5, 0),
    pivot: new Vec2(0.5, 0),
    width: HAND_UI_REFERENCE_WIDTH_PX,
    height: HAND_UI_STRIP_HEIGHT_PX,
  });
  stripEntity.addChild(rowRootEntity);

  const inputUnsubscribers: Array<() => void> = [];

  const clearRow = (): void => {
    for (const unsubscribe of inputUnsubscribers) {
      unsubscribe();
    }
    inputUnsubscribers.length = 0;
    rowRootEntity.children.forEach((child) => child.destroy());
  };

  const rebuildHandRowAsync = async (
    handTiles: readonly TableHandTile[],
  ): Promise<HandScreenSlotRecord[]> => {
    clearRow();
    if (handTiles.length === 0) {
      return [];
    }
    const spriteTextures = await Promise.all(
      handTiles.map((handTile) =>
        tileTextureCache.ensureHandSpriteLoaded(handTile.tileId, handTile.displayLabel),
      ),
    );
    const rowWidthPx = getHandUiRowWidthPx(handTiles);
    const rowEntity = new Entity('hand-row-layout');
    rowEntity.addComponent('element', {
      type: ELEMENTTYPE_GROUP,
      anchor: new Vec4(0.5, 0, 0.5, 0),
      pivot: new Vec2(0.5, 0),
      width: rowWidthPx,
      height: HAND_TILE_FACE_SPRITE_HEIGHT_PX + HAND_UI_HOVER_LIFT_PX + 8,
    });
    rowRootEntity.addChild(rowEntity);

    const centerPositionsPx = getHandUiSlotCenterPositionsPx(handTiles);
    const records: HandScreenSlotRecord[] = [];

    handTiles.forEach((handTile, index) => {
      const spriteTexture = spriteTextures[index];
      if (spriteTexture === undefined) {
        return;
      }
      const centerX = centerPositionsPx[index] ?? 0;
      const slotEntity = new Entity(`hand-slot-${index}`);
      slotEntity.addComponent('element', {
        type: ELEMENTTYPE_GROUP,
        anchor: new Vec4(0.5, 0, 0.5, 0),
        pivot: new Vec2(0.5, 0),
        width: HAND_UI_SLOT_WIDTH_PX,
        height: HAND_TILE_FACE_SPRITE_HEIGHT_PX + HAND_UI_HOVER_LIFT_PX,
        useInput: true,
      });
      slotEntity.setLocalPosition(centerX, 0, 0);
      rowEntity.addChild(slotEntity);

      const tileEntity = new Entity(`hand-tile-${handTile.tileId}-${index}`);
      tileEntity.addComponent('element', {
        type: ELEMENTTYPE_IMAGE,
        anchor: new Vec4(0.5, 0, 0.5, 0),
        pivot: new Vec2(0.5, 0),
        width: HAND_UI_TILE_DISPLAY_WIDTH_PX,
        height: HAND_TILE_FACE_SPRITE_HEIGHT_PX,
        texture: spriteTexture,
        fitMode: FITMODE_STRETCH,
        color: Color.WHITE,
        opacity: handTile.isDiscardable ? 1 : HAND_TILE_NON_DISCARDABLE_OPACITY,
        useInput: true,
      });
      slotEntity.addChild(tileEntity);

      const slotElement = slotEntity.element;
      if (slotElement !== undefined) {
        const onMouseEnter = (): void => {
          handlers.onHoverHandTileIndex(index);
        };
        const onMouseLeave = (): void => {
          handlers.onHoverHandTileIndex(undefined);
        };
        const onMouseDown = (): void => {
          if (!handTile.isDiscardable) {
            return;
          }
          handlers.onDiscardHandTileIndex(index);
        };
        slotElement.on(ElementComponent.EVENT_MOUSEENTER, onMouseEnter);
        slotElement.on(ElementComponent.EVENT_MOUSELEAVE, onMouseLeave);
        slotElement.on(ElementComponent.EVENT_MOUSEDOWN, onMouseDown);
        inputUnsubscribers.push(() => {
          slotElement.off(ElementComponent.EVENT_MOUSEENTER, onMouseEnter);
          slotElement.off(ElementComponent.EVENT_MOUSELEAVE, onMouseLeave);
          slotElement.off(ElementComponent.EVENT_MOUSEDOWN, onMouseDown);
        });
      }

      records.push({
        slotEntity,
        tileEntity,
        handTileIndex: index,
        tileId: handTile.tileId,
        displayLabel: handTile.displayLabel,
        isDiscardable: handTile.isDiscardable,
      });
    });

    screenEntity.screen?.syncDrawOrder();
    return records;
  };

  const updateHover = (
    slotRecords: readonly HandScreenSlotRecord[],
    hoveredHandTileIndex: number | undefined,
    freezeTileLift: boolean,
  ): void => {
    for (const record of slotRecords) {
      const isHovered = record.handTileIndex === hoveredHandTileIndex;
      const lift = freezeTileLift || !isHovered ? 0 : HAND_UI_HOVER_LIFT_PX;
      record.tileEntity.setLocalPosition(0, lift, 0);
      const tileElement = record.tileEntity.element;
      if (tileElement !== undefined) {
        tileElement.drawOrder = isHovered ? 1000 + record.handTileIndex : record.handTileIndex;
      }
    }
    screenEntity.screen?.syncDrawOrder();
  };

  const setStripMagentaDebug = (enabled: boolean): void => {
    const stripElement = stripEntity.element;
    if (stripElement === undefined) {
      return;
    }
    stripElement.color = enabled ? new Color(1, 0, 1) : parseHexColor(HAND_UI_STRIP_FELT_COLOR_HEX);
  };

  const getHandLayoutDebug = (
    slotRecords: readonly HandScreenSlotRecord[],
    hoveredHandTileIndex: number | undefined,
  ) => ({
    hoveredHandTileIndex,
    slots: slotRecords.map((record) => {
      const slotWorld = record.slotEntity.getPosition();
      const tileLocal = record.tileEntity.getLocalPosition();
      const tileWorld = record.tileEntity.getPosition();
      return {
        handTileIndex: record.handTileIndex,
        slotWorldPosition: { x: slotWorld.x, y: slotWorld.y, z: slotWorld.z },
        tileLocalPosition: { x: tileLocal.x, y: tileLocal.y, z: tileLocal.z },
        tileWorldPosition: { x: tileWorld.x, y: tileWorld.y, z: tileWorld.z },
        tileChildCount: record.tileEntity.children.length,
        isDiscardable: record.isDiscardable,
      };
    }),
  });

  return {
    screenEntity,
    stripEntity,
    rebuildHandRowAsync,
    updateHover,
    setStripMagentaDebug,
    getHandLayoutDebug,
  };
}
