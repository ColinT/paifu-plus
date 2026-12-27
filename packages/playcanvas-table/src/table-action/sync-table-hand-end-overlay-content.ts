import {
  ELEMENTTYPE_GROUP,
  ELEMENTTYPE_IMAGE,
  Entity,
  type GraphicsDevice,
  Vec2,
  Vec3,
  Vec4,
} from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import { PlayCanvasEntityComponentName } from '../playcanvas-entity-component-name.js';
import {
  createScreenLabelTexture,
  ScreenLabelTextureStyle,
} from '../screen-ui/create-screen-label-texture.js';
import {
  SCREEN_UI_PANEL_COLOR_HEX,
  SCREEN_UI_TEXT_COLOR_HEX,
} from '../screen-ui/screen-ui-dimensions.js';
import type { PaifuTileTextureCache } from '../paifu-tile-texture-cache.js';
import { populateTableMeldPreviewSlotEntities } from './create-table-meld-preview-tile-entities.js';
import {
  TableHandEndOverlayKind,
  TableHandEndOverlayStepPresentationKind,
  TableHandEndWinHandSegmentKind,
  type TableHandEndOverlayViewModel,
} from './table-action-view-model.js';
import { getTableMeldPreviewSlotsRowWidthPx } from './get-table-meld-preview-button-width-px.js';
import {
  TABLE_HAND_END_LABEL_MAX_WIDTH_PX,
  getTableHandEndContentRowLeftOffsetPx,
} from './table-hand-end-overlay-layout.js';
import {
  TABLE_MELD_PREVIEW_TILE_HEIGHT_PX,
  TABLE_MELD_PREVIEW_TILE_WIDTH_PX,
} from './table-meld-preview-dimensions.js';

export type TableHandEndOverlayContentEntities = {
  readonly summaryText: Entity;
  readonly winHandRow: Entity;
  readonly doraRow: Entity;
  readonly uraRow: Entity;
  readonly detailText: Entity;
};

function setLabelEntity(
  entity: Entity,
  graphicsDevice: GraphicsDevice,
  label: string,
  style: ScreenLabelTextureStyle,
  maxWidthPx: number,
): void {
  const element = entity.element;
  if (element === undefined) {
    return;
  }
  const { texture, widthPx, heightPx } = createScreenLabelTexture(graphicsDevice, {
    label,
    style,
    maxWidthPx,
    textColorHex: SCREEN_UI_TEXT_COLOR_HEX,
    backgroundColorHex: SCREEN_UI_PANEL_COLOR_HEX,
  });
  element.texture = texture;
  element.width = widthPx;
  element.height = heightPx;
}

function appendTileIdRow(
  rowEntity: Entity,
  graphicsDevice: GraphicsDevice,
  tileTextureCache: PaifuTileTextureCache,
  tileIds: readonly TileId[],
): void {
  for (const child of [...rowEntity.children]) {
    child.destroy();
  }
  let cursorX = 0;
  for (const tileId of tileIds) {
    const tileEntity = new Entity('hand-end-indicator-tile');
    rowEntity.addChild(tileEntity);
    tileEntity.setLocalPosition(new Vec3(cursorX + TABLE_MELD_PREVIEW_TILE_WIDTH_PX / 2, 0, 0));
    tileEntity.addComponent(PlayCanvasEntityComponentName.Element, {
      type: ELEMENTTYPE_IMAGE,
      anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
      pivot: new Vec2(0.5, 0.5),
      width: TABLE_MELD_PREVIEW_TILE_WIDTH_PX,
      height: TABLE_MELD_PREVIEW_TILE_HEIGHT_PX,
      useInput: false,
    });
    const element = tileEntity.element;
    if (element !== undefined) {
      element.texture = tileTextureCache.getLoadedTileFace(tileId);
    }
    cursorX += TABLE_MELD_PREVIEW_TILE_WIDTH_PX;
  }
}

function appendWinHandSegmentsToRow(
  rowEntity: Entity,
  graphicsDevice: GraphicsDevice,
  tileTextureCache: PaifuTileTextureCache,
  viewModel: Extract<TableHandEndOverlayViewModel, { kind: TableHandEndOverlayKind.Shown }>,
): void {
  for (const child of [...rowEntity.children]) {
    child.destroy();
  }
  if (viewModel.scoringStep === undefined) {
    return;
  }
  let cursorX = 0;
  for (const segment of viewModel.scoringStep.winHandSegments) {
    if (segment.kind === TableHandEndWinHandSegmentKind.Concealed) {
      for (const tileId of segment.tileIds) {
        appendTileIdRow(
          (() => {
            const group = new Entity('concealed-run');
            rowEntity.addChild(group);
            group.setLocalPosition(new Vec3(cursorX, 0, 0));
            return group;
          })(),
          graphicsDevice,
          tileTextureCache,
          [tileId],
        );
        cursorX += TABLE_MELD_PREVIEW_TILE_WIDTH_PX;
      }
      continue;
    }
    if (segment.kind === TableHandEndWinHandSegmentKind.WinningTile) {
      appendTileIdRow(
        (() => {
          const group = new Entity('winning-tile');
          rowEntity.addChild(group);
          group.setLocalPosition(new Vec3(cursorX + 8, 0, 0));
          return group;
        })(),
        graphicsDevice,
        tileTextureCache,
        [segment.tileId],
      );
      cursorX += TABLE_MELD_PREVIEW_TILE_WIDTH_PX + 8;
      continue;
    }
    const meldGroup = new Entity('open-meld');
    rowEntity.addChild(meldGroup);
    meldGroup.setLocalPosition(new Vec3(cursorX, 0, 0));
    const content = new Entity('meld-content');
    meldGroup.addChild(content);
    populateTableMeldPreviewSlotEntities(
      content,
      graphicsDevice,
      tileTextureCache,
      segment.meldPreviewSlots,
    );
    cursorX += getTableMeldPreviewSlotsRowWidthPx(segment.meldPreviewSlots) + 4;
  }
}

export function createTableHandEndOverlayContentEntities(
  handEndPanel: Entity,
): TableHandEndOverlayContentEntities {
  function createTextEntity(name: string, y: number): Entity {
    const entity = new Entity(name);
    handEndPanel.addChild(entity);
    entity.setLocalPosition(0, y, 0);
    entity.addComponent(PlayCanvasEntityComponentName.Element, {
      type: ELEMENTTYPE_IMAGE,
      anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
      pivot: new Vec2(0.5, 0.5),
      width: TABLE_HAND_END_LABEL_MAX_WIDTH_PX,
      height: 48,
      useInput: false,
    });
    return entity;
  }

  const winHandRow = new Entity('hand-end-win-hand-row');
  handEndPanel.addChild(winHandRow);
  const contentRowLeft = getTableHandEndContentRowLeftOffsetPx();
  winHandRow.setLocalPosition(contentRowLeft, 60, 0);
  winHandRow.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_GROUP,
    anchor: new Vec4(0, 0.5, 0, 0.5),
    pivot: new Vec2(0, 0.5),
    width: TABLE_HAND_END_LABEL_MAX_WIDTH_PX,
    height: TABLE_MELD_PREVIEW_TILE_HEIGHT_PX,
    useInput: false,
  });

  const doraRow = new Entity('hand-end-dora-row');
  handEndPanel.addChild(doraRow);
  doraRow.setLocalPosition(contentRowLeft, 8, 0);
  doraRow.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_GROUP,
    anchor: new Vec4(0, 0.5, 0, 0.5),
    pivot: new Vec2(0, 0.5),
    width: TABLE_HAND_END_LABEL_MAX_WIDTH_PX,
    height: TABLE_MELD_PREVIEW_TILE_HEIGHT_PX,
    useInput: false,
  });

  const uraRow = new Entity('hand-end-ura-row');
  handEndPanel.addChild(uraRow);
  uraRow.setLocalPosition(contentRowLeft, -44, 0);
  uraRow.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_GROUP,
    anchor: new Vec4(0, 0.5, 0, 0.5),
    pivot: new Vec2(0, 0.5),
    width: TABLE_HAND_END_LABEL_MAX_WIDTH_PX,
    height: TABLE_MELD_PREVIEW_TILE_HEIGHT_PX,
    useInput: false,
  });

  return {
    summaryText: createTextEntity('hand-end-summary', 118),
    winHandRow,
    doraRow,
    uraRow,
    detailText: createTextEntity('hand-end-detail', -110),
  };
}

export function syncTableHandEndOverlayContent(
  entities: TableHandEndOverlayContentEntities,
  graphicsDevice: GraphicsDevice,
  tileTextureCache: PaifuTileTextureCache,
  viewModel: TableHandEndOverlayViewModel,
): void {
  if (viewModel.kind !== TableHandEndOverlayKind.Shown) {
    entities.summaryText.enabled = false;
    entities.winHandRow.enabled = false;
    entities.doraRow.enabled = false;
    entities.uraRow.enabled = false;
    entities.detailText.enabled = false;
    return;
  }

  if (viewModel.ryuukyokuSummaryLines !== undefined) {
    entities.summaryText.enabled = true;
    setLabelEntity(
      entities.summaryText,
      graphicsDevice,
      viewModel.ryuukyokuSummaryLines.join('\n'),
      ScreenLabelTextureStyle.Body,
      TABLE_HAND_END_LABEL_MAX_WIDTH_PX,
    );
    entities.winHandRow.enabled = false;
    entities.doraRow.enabled = false;
    entities.uraRow.enabled = false;
    entities.detailText.enabled = false;
    return;
  }

  if (viewModel.stepPresentation === TableHandEndOverlayStepPresentationKind.Scoring) {
    const scoringStep = viewModel.scoringStep;
    entities.summaryText.enabled = scoringStep !== undefined;
    if (scoringStep !== undefined) {
      setLabelEntity(
        entities.summaryText,
        graphicsDevice,
        scoringStep.summaryLines.join('\n'),
        ScreenLabelTextureStyle.Body,
        TABLE_HAND_END_LABEL_MAX_WIDTH_PX,
      );
      entities.winHandRow.enabled = true;
      appendWinHandSegmentsToRow(entities.winHandRow, graphicsDevice, tileTextureCache, viewModel);
      entities.doraRow.enabled = scoringStep.doraIndicatorTileIds.length > 0;
      if (scoringStep.doraIndicatorTileIds.length > 0) {
        appendTileIdRow(
          entities.doraRow,
          graphicsDevice,
          tileTextureCache,
          scoringStep.doraIndicatorTileIds,
        );
      }
      entities.uraRow.enabled = scoringStep.uraIndicatorTileIds.length > 0;
      if (scoringStep.uraIndicatorTileIds.length > 0) {
        appendTileIdRow(
          entities.uraRow,
          graphicsDevice,
          tileTextureCache,
          scoringStep.uraIndicatorTileIds,
        );
      }
      const yakuBlock =
        scoringStep.yakuLines.length > 0 ? ['Yaku', ...scoringStep.yakuLines].join('\n') : '';
      entities.detailText.enabled = yakuBlock.length > 0;
      if (yakuBlock.length > 0) {
        setLabelEntity(
          entities.detailText,
          graphicsDevice,
          yakuBlock,
          ScreenLabelTextureStyle.Body,
          TABLE_HAND_END_LABEL_MAX_WIDTH_PX,
        );
      }
    }
    return;
  }

  const settlement = viewModel.settlementStep;
  entities.winHandRow.enabled = false;
  entities.doraRow.enabled = false;
  entities.uraRow.enabled = false;
  entities.summaryText.enabled = false;
  entities.detailText.enabled = settlement !== undefined;
  if (settlement === undefined) {
    return;
  }
  const lines: string[] = ['Payments'];
  for (const row of settlement.paymentRows) {
    lines.push(`${row.kindLabel} · ${row.fromLabel} → ${row.toLabel} · ${row.pointsLabel}`);
  }
  lines.push('');
  lines.push('Net');
  for (const row of settlement.netRows) {
    lines.push(`${row.nameLabel} · ${row.beforeLabel} → ${row.deltaLabel} → ${row.afterLabel}`);
  }
  setLabelEntity(
    entities.detailText,
    graphicsDevice,
    lines.join('\n'),
    ScreenLabelTextureStyle.Body,
    TABLE_HAND_END_LABEL_MAX_WIDTH_PX,
  );
}
