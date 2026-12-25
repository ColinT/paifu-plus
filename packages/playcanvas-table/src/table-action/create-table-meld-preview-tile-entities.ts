import {
  Color,
  ELEMENTTYPE_IMAGE,
  Entity,
  FITMODE_STRETCH,
  type GraphicsDevice,
  Vec2,
  Vec3,
  Vec4,
} from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import { PlayCanvasEntityComponentName } from '../playcanvas-entity-component-name.js';
import { createSolidColorTexture } from '../screen-ui/create-solid-color-texture.js';
import type { PaifuTileTextureCache } from '../paifu-tile-texture-cache.js';
import {
  TableMeldPreviewSlotKind,
  type TableMeldPreviewSlotViewModel,
  type TableMeldPreviewTileViewModel,
} from './table-action-view-model.js';
import {
  TABLE_MELD_PREVIEW_TILE_HEIGHT_PX,
  TABLE_MELD_PREVIEW_TILE_WIDTH_PX,
} from './table-meld-preview-dimensions.js';

function getTileEntitySizePx(tile: TableMeldPreviewTileViewModel): {
  readonly widthPx: number;
  readonly heightPx: number;
} {
  if (tile.isCalledTile) {
    return {
      widthPx: TABLE_MELD_PREVIEW_TILE_HEIGHT_PX,
      heightPx: TABLE_MELD_PREVIEW_TILE_WIDTH_PX,
    };
  }
  return {
    widthPx: TABLE_MELD_PREVIEW_TILE_WIDTH_PX,
    heightPx: TABLE_MELD_PREVIEW_TILE_HEIGHT_PX,
  };
}

function setTileFaceTexture(
  graphicsDevice: GraphicsDevice,
  tileTextureCache: PaifuTileTextureCache,
  entity: Entity,
  tileId: TileId | null,
): void {
  const element = entity.element;
  if (element === undefined) {
    return;
  }
  if (tileId === null) {
    element.texture = createSolidColorTexture(graphicsDevice, '#e8e2d6', 8, 8);
    return;
  }
  element.texture = tileTextureCache.getLoadedTileFace(tileId);
}

function appendPreviewTileEntity(
  parent: Entity,
  graphicsDevice: GraphicsDevice,
  tileTextureCache: PaifuTileTextureCache,
  tile: TableMeldPreviewTileViewModel,
  centerXPx: number,
  bottomYPx = 0,
): number {
  const size = getTileEntitySizePx(tile);
  const entity = new Entity('meld-preview-tile');
  parent.addChild(entity);
  entity.setLocalPosition(new Vec3(centerXPx, bottomYPx, 0));
  if (tile.isCalledTile) {
    entity.setLocalEulerAngles(0, 0, -90);
  }
  entity.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0, 0.5, 0),
    pivot: new Vec2(0.5, 0),
    width: size.widthPx,
    height: size.heightPx,
    fitMode: FITMODE_STRETCH,
    color: Color.WHITE,
    useInput: false,
  });
  setTileFaceTexture(graphicsDevice, tileTextureCache, entity, tile.tileId);
  return size.widthPx;
}

export function populateTableMeldPreviewSlotEntities(
  parent: Entity,
  graphicsDevice: GraphicsDevice,
  tileTextureCache: PaifuTileTextureCache,
  meldPreviewSlots: readonly TableMeldPreviewSlotViewModel[],
): void {
  for (const child of [...parent.children]) {
    child.destroy();
  }
  let cursorXPx = 0;
  for (const slot of meldPreviewSlots) {
    if (slot.kind === TableMeldPreviewSlotKind.Single) {
      const advance = appendPreviewTileEntity(
        parent,
        graphicsDevice,
        tileTextureCache,
        slot.tile,
        cursorXPx + getTileEntitySizePx(slot.tile).widthPx / 2,
      );
      cursorXPx += advance;
      continue;
    }
    const stackEntity = new Entity('meld-preview-kakan-stack');
    parent.addChild(stackEntity);
    const stackX = cursorXPx + getTileEntitySizePx(slot.calledTile).widthPx / 2;
    stackEntity.setLocalPosition(new Vec3(stackX, 0, 0));
    const calledSize = getTileEntitySizePx(slot.calledTile);
    appendPreviewTileEntity(
      stackEntity,
      graphicsDevice,
      tileTextureCache,
      slot.calledTile,
      calledSize.widthPx / 2,
    );
    appendPreviewTileEntity(
      stackEntity,
      graphicsDevice,
      tileTextureCache,
      slot.addedTile,
      calledSize.widthPx / 2,
      calledSize.heightPx,
    );
    cursorXPx += getTileEntitySizePx(slot.calledTile).widthPx;
  }
}
