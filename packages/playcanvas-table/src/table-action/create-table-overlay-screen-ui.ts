import {
  Color,
  ELEMENTTYPE_IMAGE,
  ElementComponent,
  Entity,
  FITMODE_STRETCH,
  PIXELFORMAT_RGBA8,
  SCALEMODE_BLEND,
  Texture,
  Vec2,
  Vec3,
  Vec4,
  type AppBase,
  type GraphicsDevice,
} from 'playcanvas';
import { setTileFaceTextureSampling } from '../set-tile-face-texture-sampling.js';
import {
  SCREEN_UI_BODY_FONT_WEIGHT,
  SCREEN_UI_FONT_FAMILY,
} from '../screen-ui/screen-ui-dimensions.js';
import { PlayCanvasEntityComponentName } from '../playcanvas-entity-component-name.js';
import {
  createScreenLabelTexture,
  ScreenLabelTextureStyle,
} from '../screen-ui/create-screen-label-texture.js';
import { createSolidColorTexture } from '../screen-ui/create-solid-color-texture.js';
import {
  SCREEN_UI_ACTION_BUTTON_WIDTH_PX,
  SCREEN_UI_BACKGROUND_COLOR_HEX,
  SCREEN_UI_BUTTON_COLOR_HEX,
  SCREEN_UI_BUTTON_DISABLED_COLOR_HEX,
  SCREEN_UI_BUTTON_HEIGHT_PX,
  SCREEN_UI_BUTTON_HOVER_COLOR_HEX,
  SCREEN_UI_BUTTON_MIN_WIDTH_PX,
  SCREEN_UI_PANEL_COLOR_HEX,
  SCREEN_UI_REFERENCE_HEIGHT_PX,
  SCREEN_UI_REFERENCE_WIDTH_PX,
  SCREEN_UI_TEXT_COLOR_HEX,
} from '../screen-ui/screen-ui-dimensions.js';
import { getTableActionButtonPosition } from './table-action-screen-layout.js';
import { TableHandEndOverlayKind, type TableOverlayViewModel } from './table-action-view-model.js';

export type TableOverlayScreenUiHandlers = {
  readonly onRiichiToggle: () => void;
  readonly onActionWireIndex: (wireIndex: number) => void;
  readonly onHandEndAdvance: () => void;
};

type ScreenButtonSlot = {
  readonly entity: Entity;
  readonly element: ElementComponent;
  isEnabled: boolean;
  onClick: (() => void) | undefined;
};

function createScreenRoot(application: AppBase, name: string, priority: number): Entity {
  const screenEntity = new Entity(name);
  screenEntity.addComponent(PlayCanvasEntityComponentName.Screen, {
    screenSpace: true,
    referenceResolution: new Vec2(SCREEN_UI_REFERENCE_WIDTH_PX, SCREEN_UI_REFERENCE_HEIGHT_PX),
    scaleMode: SCALEMODE_BLEND,
    scaleBlend: 0.5,
    priority,
  });
  application.root.addChild(screenEntity);
  return screenEntity;
}

function setElementSolidTexture(
  graphicsDevice: GraphicsDevice,
  entity: Entity,
  colorHex: string,
): void {
  const element = entity.element;
  if (element === undefined) {
    return;
  }
  element.texture = createSolidColorTexture(graphicsDevice, colorHex, 4, 4);
}

function setButtonTexture(
  graphicsDevice: GraphicsDevice,
  slot: ScreenButtonSlot,
  label: string,
  backgroundHex: string,
  widthPx: number,
  heightPx: number,
): void {
  const { texture } = createScreenLabelTexture(graphicsDevice, {
    label,
    style: ScreenLabelTextureStyle.Button,
    maxWidthPx: widthPx,
    textColorHex: SCREEN_UI_TEXT_COLOR_HEX,
    backgroundColorHex: backgroundHex,
    fixedWidthPx: widthPx,
    fixedHeightPx: heightPx,
  });
  slot.element.texture = texture;
  slot.element.width = widthPx;
  slot.element.height = heightPx;
}

function createScreenButton(
  parent: Entity,
  graphicsDevice: GraphicsDevice,
  label: string,
  position: import('playcanvas').Vec3,
  widthPx: number,
  heightPx: number,
): ScreenButtonSlot {
  const entity = new Entity(label);
  parent.addChild(entity);
  entity.setLocalPosition(position);
  entity.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0, 0.5, 0),
    pivot: new Vec2(0.5, 0),
    width: widthPx,
    height: heightPx,
    color: Color.WHITE,
    useInput: true,
  });
  const element = entity.element;
  if (element === undefined) {
    throw new Error('Screen button is missing an element component');
  }
  element.fitMode = FITMODE_STRETCH;
  const slot: ScreenButtonSlot = { entity, element, isEnabled: true, onClick: undefined };
  entity.name = label;
  setButtonTexture(graphicsDevice, slot, label, SCREEN_UI_BUTTON_COLOR_HEX, widthPx, heightPx);
  element.on(ElementComponent.EVENT_MOUSEENTER, () => {
    if (!slot.isEnabled) {
      return;
    }
    setButtonTexture(
      graphicsDevice,
      slot,
      label,
      SCREEN_UI_BUTTON_HOVER_COLOR_HEX,
      widthPx,
      heightPx,
    );
  });
  element.on(ElementComponent.EVENT_MOUSELEAVE, () => {
    const backgroundHex =
      slot.onClick === undefined ? SCREEN_UI_BUTTON_DISABLED_COLOR_HEX : SCREEN_UI_BUTTON_COLOR_HEX;
    setButtonTexture(graphicsDevice, slot, label, backgroundHex, widthPx, heightPx);
  });
  element.on(ElementComponent.EVENT_CLICK, () => {
    if (!slot.isEnabled || slot.onClick === undefined) {
      return;
    }
    slot.onClick();
  });
  return slot;
}

function setMultilineTextEntityTexture(
  entity: Entity,
  graphicsDevice: GraphicsDevice,
  lines: readonly string[],
  textColorHex: string,
  widthPx: number,
  heightPx: number,
  backgroundColorHex: string,
): void {
  const element = entity.element;
  if (element === undefined) {
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for multiline overlay text');
  }
  const fontSize = 18;
  const lineHeight = 24;
  context.fillStyle = backgroundColorHex;
  context.fillRect(0, 0, widthPx, heightPx);
  context.fillStyle = textColorHex;
  context.font = `${SCREEN_UI_BODY_FONT_WEIGHT} ${fontSize}px ${SCREEN_UI_FONT_FAMILY}`;
  context.textAlign = 'left';
  context.textBaseline = 'top';
  let y = 12;
  for (const line of lines) {
    context.fillText(line, 16, y, widthPx - 32);
    y += lineHeight;
  }
  const texture = new Texture(graphicsDevice, {
    width: widthPx,
    height: heightPx,
    format: PIXELFORMAT_RGBA8,
    mipmaps: false,
  });
  texture.setSource(canvas);
  setTileFaceTextureSampling(texture, graphicsDevice);
  element.texture = texture;
  element.width = widthPx;
  element.height = heightPx;
}

function setTextEntityTexture(
  entity: Entity,
  graphicsDevice: GraphicsDevice,
  label: string,
  style: ScreenLabelTextureStyle,
  textColorHex: string,
  maxWidthPx: number,
  backgroundColorHex?: string,
): void {
  const element = entity.element;
  if (element === undefined) {
    return;
  }
  const { texture, widthPx, heightPx } = createScreenLabelTexture(graphicsDevice, {
    label,
    style,
    maxWidthPx,
    textColorHex,
    backgroundColorHex,
  });
  element.texture = texture;
  element.width = widthPx;
  element.height = heightPx;
}

export type TableOverlayScreenUiSetup = {
  readonly setViewModel: (viewModel: TableOverlayViewModel) => void;
  readonly destroy: () => void;
};

export function createTableOverlayScreenUi(
  application: AppBase,
  handlers: TableOverlayScreenUiHandlers,
): TableOverlayScreenUiSetup {
  const graphicsDevice = application.graphicsDevice;
  const actionScreen = createScreenRoot(application, 'table-action-screen', 2);
  const handEndScreen = createScreenRoot(application, 'table-hand-end-screen', 3);

  const riichiToggleButton = createScreenButton(
    actionScreen,
    graphicsDevice,
    'Riichi',
    getTableActionButtonPosition(0, 0, 1),
    SCREEN_UI_ACTION_BUTTON_WIDTH_PX,
    SCREEN_UI_BUTTON_HEIGHT_PX,
  );
  riichiToggleButton.entity.enabled = false;

  const actionBarButtons: ScreenButtonSlot[] = [];

  const handEndScrim = new Entity('hand-end-scrim');
  handEndScreen.addChild(handEndScrim);
  handEndScrim.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0, 0, 1, 1),
    pivot: new Vec2(0, 0),
    width: SCREEN_UI_REFERENCE_WIDTH_PX,
    height: SCREEN_UI_REFERENCE_HEIGHT_PX,
    color: Color.WHITE,
    useInput: true,
  });
  setElementSolidTexture(graphicsDevice, handEndScrim, SCREEN_UI_BACKGROUND_COLOR_HEX);
  const handEndScrimElement = handEndScrim.element;
  if (handEndScrimElement !== undefined) {
    handEndScrimElement.color = new Color(0, 0, 0, 0.82);
  }

  const handEndPanel = new Entity('hand-end-panel');
  handEndScreen.addChild(handEndPanel);
  handEndPanel.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 640,
    height: 420,
    color: Color.WHITE,
    useInput: false,
  });
  setElementSolidTexture(graphicsDevice, handEndPanel, SCREEN_UI_PANEL_COLOR_HEX);

  const handEndTitle = new Entity('hand-end-title');
  handEndPanel.addChild(handEndTitle);
  handEndTitle.setLocalPosition(0, 168, 0);
  handEndTitle.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 520,
    height: 36,
    useInput: false,
  });

  const handEndStepLabel = new Entity('hand-end-step');
  handEndPanel.addChild(handEndStepLabel);
  handEndStepLabel.setLocalPosition(200, 168, 0);
  handEndStepLabel.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 200,
    height: 28,
    useInput: false,
  });

  const handEndBody = new Entity('hand-end-body');
  handEndPanel.addChild(handEndBody);
  handEndBody.setLocalPosition(0, 20, 0);
  handEndBody.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 580,
    height: 260,
    useInput: false,
  });

  const handEndWaiting = new Entity('hand-end-waiting');
  handEndPanel.addChild(handEndWaiting);
  handEndWaiting.setLocalPosition(0, -150, 0);
  handEndWaiting.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 480,
    height: 32,
    useInput: false,
  });

  const handEndAdvanceButton = createScreenButton(
    handEndPanel,
    graphicsDevice,
    'Continue',
    new Vec3(0, -168, 0),
    SCREEN_UI_ACTION_BUTTON_WIDTH_PX,
    SCREEN_UI_BUTTON_HEIGHT_PX,
  );
  handEndAdvanceButton.onClick = () => {
    handlers.onHandEndAdvance();
  };

  riichiToggleButton.onClick = () => {
    handlers.onRiichiToggle();
  };

  handEndScreen.enabled = false;
  handEndScrim.enabled = false;
  handEndPanel.enabled = false;

  function setViewModel(viewModel: TableOverlayViewModel): void {
    const actions = viewModel.actions;
    const isHandEndShown = viewModel.handEnd.kind === TableHandEndOverlayKind.Shown;
    handEndScreen.enabled = isHandEndShown;
    handEndScrim.enabled = isHandEndShown;
    handEndPanel.enabled = isHandEndShown;
    actionScreen.enabled = !isHandEndShown;

    if (isHandEndShown) {
      setTextEntityTexture(
        handEndTitle,
        graphicsDevice,
        viewModel.handEnd.title,
        ScreenLabelTextureStyle.Title,
        SCREEN_UI_TEXT_COLOR_HEX,
        520,
      );
      if (viewModel.handEnd.stepLabel !== undefined) {
        handEndStepLabel.enabled = true;
        setTextEntityTexture(
          handEndStepLabel,
          graphicsDevice,
          viewModel.handEnd.stepLabel,
          ScreenLabelTextureStyle.Muted,
          SCREEN_UI_TEXT_COLOR_HEX,
          200,
        );
      } else {
        handEndStepLabel.enabled = false;
      }
      setMultilineTextEntityTexture(
        handEndBody,
        graphicsDevice,
        viewModel.handEnd.bodyLines,
        SCREEN_UI_TEXT_COLOR_HEX,
        580,
        260,
        SCREEN_UI_PANEL_COLOR_HEX,
      );
      if (viewModel.handEnd.waitingMessage !== undefined) {
        handEndWaiting.enabled = true;
        setTextEntityTexture(
          handEndWaiting,
          graphicsDevice,
          viewModel.handEnd.waitingMessage,
          ScreenLabelTextureStyle.Body,
          SCREEN_UI_TEXT_COLOR_HEX,
          480,
        );
      } else {
        handEndWaiting.enabled = false;
      }
      handEndAdvanceButton.entity.enabled = viewModel.handEnd.isAdvanceButtonShown;
      if (viewModel.handEnd.isAdvanceButtonShown) {
        setButtonTexture(
          graphicsDevice,
          handEndAdvanceButton,
          viewModel.handEnd.advanceButtonLabel,
          SCREEN_UI_BUTTON_COLOR_HEX,
          SCREEN_UI_ACTION_BUTTON_WIDTH_PX,
          SCREEN_UI_BUTTON_HEIGHT_PX,
        );
        handEndAdvanceButton.isEnabled = true;
        handEndAdvanceButton.onClick = () => {
          handlers.onHandEndAdvance();
        };
      }
      return;
    }

    riichiToggleButton.entity.enabled = actions.isRiichiToggleShown;
    if (actions.isRiichiToggleShown) {
      const riichiRowIndex = actions.bars.length;
      riichiToggleButton.entity.setLocalPosition(
        getTableActionButtonPosition(riichiRowIndex, 0, 1),
      );
      setButtonTexture(
        graphicsDevice,
        riichiToggleButton,
        actions.riichiToggleLabel,
        SCREEN_UI_BUTTON_COLOR_HEX,
        SCREEN_UI_ACTION_BUTTON_WIDTH_PX,
        SCREEN_UI_BUTTON_HEIGHT_PX,
      );
      riichiToggleButton.isEnabled = true;
    }

    let totalButtonsNeeded = 0;
    for (const bar of actions.bars) {
      totalButtonsNeeded += bar.buttons.length;
    }
    while (actionBarButtons.length < totalButtonsNeeded) {
      const slotIndex = actionBarButtons.length;
      const button = createScreenButton(
        actionScreen,
        graphicsDevice,
        `Action ${slotIndex}`,
        getTableActionButtonPosition(0, 0, 1),
        SCREEN_UI_BUTTON_MIN_WIDTH_PX,
        SCREEN_UI_BUTTON_HEIGHT_PX,
      );
      actionBarButtons.push(button);
    }

    let slotIndex = 0;
    for (let barIndex = 0; barIndex < actions.bars.length; barIndex += 1) {
      const bar = actions.bars[barIndex]!;
      const buttonCount = bar.buttons.length;
      for (let buttonIndex = 0; buttonIndex < bar.buttons.length; buttonIndex += 1) {
        const buttonModel = bar.buttons[buttonIndex]!;
        const slot = actionBarButtons[slotIndex]!;
        slotIndex += 1;
        slot.entity.enabled = true;
        const position = getTableActionButtonPosition(barIndex, buttonIndex, buttonCount);
        slot.entity.setLocalPosition(position);
        setButtonTexture(
          graphicsDevice,
          slot,
          buttonModel.label,
          SCREEN_UI_BUTTON_COLOR_HEX,
          SCREEN_UI_BUTTON_MIN_WIDTH_PX,
          SCREEN_UI_BUTTON_HEIGHT_PX,
        );
        slot.isEnabled = true;
        const wireIndex = buttonModel.wireIndex;
        slot.onClick = () => {
          handlers.onActionWireIndex(wireIndex);
        };
      }
    }
    for (; slotIndex < actionBarButtons.length; slotIndex += 1) {
      actionBarButtons[slotIndex]!.entity.enabled = false;
    }
  }

  return {
    setViewModel,
    destroy: () => {
      actionScreen.destroy();
      handEndScreen.destroy();
    },
  };
}
