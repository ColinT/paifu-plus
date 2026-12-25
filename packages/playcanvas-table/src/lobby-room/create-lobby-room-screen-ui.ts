import {
  Color,
  type AppBase,
  ELEMENTTYPE_IMAGE,
  ElementComponent,
  Entity,
  FITMODE_STRETCH,
  SCALEMODE_BLEND,
  Vec2,
  Vec3,
  Vec4,
  type GraphicsDevice,
} from 'playcanvas';
import { PlayCanvasEntityComponentName } from '../playcanvas-entity-component-name.js';
import {
  createScreenLabelTexture,
  ScreenLabelTextureStyle,
} from '../screen-ui/create-screen-label-texture.js';
import { createSolidColorTexture } from '../screen-ui/create-solid-color-texture.js';
import {
  SCREEN_UI_BACKGROUND_COLOR_HEX,
  SCREEN_UI_BUTTON_COLOR_HEX,
  SCREEN_UI_BUTTON_DISABLED_COLOR_HEX,
  SCREEN_UI_BUTTON_GAP_PX,
  SCREEN_UI_BUTTON_HEIGHT_PX,
  SCREEN_UI_BUTTON_HOVER_COLOR_HEX,
  SCREEN_UI_BUTTON_MIN_WIDTH_PX,
  SCREEN_UI_BUTTON_SELECTED_COLOR_HEX,
  SCREEN_UI_ERROR_COLOR_HEX,
  SCREEN_UI_JOIN_FIELD_BORDER_HEX,
  SCREEN_UI_MUTED_TEXT_COLOR_HEX,
  SCREEN_UI_PANEL_COLOR_HEX,
  SCREEN_UI_REFERENCE_HEIGHT_PX,
  SCREEN_UI_REFERENCE_WIDTH_PX,
  SCREEN_UI_TEXT_COLOR_HEX,
} from '../screen-ui/screen-ui-dimensions.js';
import {
  getJoinRoomIdAfterBackspace,
  getJoinRoomIdAfterClear,
  getJoinRoomIdAfterDigit,
} from './get-join-room-id-after-key.js';
import {
  LobbyRoomFormStatusKind,
  LobbyRoomScreenKind,
  LobbyRoomSeatHostActionKind,
  type LobbyRoomViewModel,
} from './lobby-room-view-model.js';
import type { LobbyRoomSceneHandlers } from './lobby-room-scene-handlers.js';

type ScreenButtonSlot = {
  readonly entity: Entity;
  readonly element: ElementComponent;
  isEnabled: boolean;
  onClick: (() => void) | undefined;
};

function createScreenRoot(application: AppBase): Entity {
  const screenEntity = new Entity('lobby-room-screen');
  screenEntity.addComponent(PlayCanvasEntityComponentName.Screen, {
    screenSpace: true,
    referenceResolution: new Vec2(SCREEN_UI_REFERENCE_WIDTH_PX, SCREEN_UI_REFERENCE_HEIGHT_PX),
    scaleMode: SCALEMODE_BLEND,
    scaleBlend: 0.5,
    priority: 0,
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

function createPanelBackground(
  screenRoot: Entity,
  graphicsDevice: GraphicsDevice,
  name: string,
  widthPx: number,
  heightPx: number,
): Entity {
  const panel = new Entity(name);
  panel.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: widthPx,
    height: heightPx,
    color: Color.WHITE,
    useInput: false,
  });
  screenRoot.addChild(panel);
  setElementSolidTexture(graphicsDevice, panel, SCREEN_UI_PANEL_COLOR_HEX);
  return panel;
}

function hexToColor(hex: string): Color {
  const normalized = hex.replace('#', '');
  const red = parseInt(normalized.slice(0, 2), 16) / 255;
  const green = parseInt(normalized.slice(2, 4), 16) / 255;
  const blue = parseInt(normalized.slice(4, 6), 16) / 255;
  return new Color(red, green, blue, 1);
}

function setButtonTexture(
  graphicsDevice: GraphicsDevice,
  slot: ScreenButtonSlot,
  label: string,
  backgroundHex: string,
): void {
  const { texture, widthPx, heightPx } = createScreenLabelTexture(graphicsDevice, {
    label,
    style: ScreenLabelTextureStyle.Button,
    maxWidthPx: 320,
    textColorHex: SCREEN_UI_TEXT_COLOR_HEX,
    backgroundColorHex: backgroundHex,
  });
  slot.element.texture = texture;
  slot.element.width = Math.max(SCREEN_UI_BUTTON_MIN_WIDTH_PX, widthPx);
  slot.element.height = Math.max(SCREEN_UI_BUTTON_HEIGHT_PX, heightPx);
}

function createScreenButton(
  screenRoot: Entity,
  graphicsDevice: GraphicsDevice,
  name: string,
  position: Vec3,
): ScreenButtonSlot {
  const entity = new Entity(name);
  entity.setLocalPosition(position);
  entity.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: SCREEN_UI_BUTTON_MIN_WIDTH_PX,
    height: SCREEN_UI_BUTTON_HEIGHT_PX,
    fitMode: FITMODE_STRETCH,
    color: Color.WHITE,
    useInput: true,
  });
  screenRoot.addChild(entity);
  const element = entity.element;
  if (element === undefined) {
    throw new Error(`Screen button "${name}" is missing an element component`);
  }
  const slot: ScreenButtonSlot = {
    entity,
    element,
    isEnabled: true,
    onClick: undefined,
  };
  setButtonTexture(graphicsDevice, slot, name, SCREEN_UI_BUTTON_COLOR_HEX);
  element.on(ElementComponent.EVENT_MOUSEENTER, () => {
    if (!slot.isEnabled || slot.onClick === undefined) {
      return;
    }
    const label = slot.entity.name;
    setButtonTexture(graphicsDevice, slot, label, SCREEN_UI_BUTTON_HOVER_COLOR_HEX);
  });
  element.on(ElementComponent.EVENT_MOUSELEAVE, () => {
    if (!slot.isEnabled) {
      return;
    }
    const label = slot.entity.name;
    const backgroundHex =
      slot.onClick === undefined ? SCREEN_UI_BUTTON_DISABLED_COLOR_HEX : SCREEN_UI_BUTTON_COLOR_HEX;
    setButtonTexture(graphicsDevice, slot, label, backgroundHex);
  });
  element.on(ElementComponent.EVENT_CLICK, () => {
    if (!slot.isEnabled || slot.onClick === undefined) {
      return;
    }
    slot.onClick();
  });
  return slot;
}

function setTextEntityTexture(
  entity: Entity,
  graphicsDevice: GraphicsDevice,
  label: string,
  style: ScreenLabelTextureStyle,
  textColorHex: string,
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
    textColorHex,
  });
  element.texture = texture;
  element.width = widthPx;
  element.height = heightPx;
}

export type LobbyRoomScreenUiSetup = {
  readonly setViewModel: (viewModel: LobbyRoomViewModel) => void;
  readonly isJoinFieldFocused: () => boolean;
  readonly applyKeyboardDigit: (digit: string) => void;
  readonly applyKeyboardBackspace: () => void;
};

export function createLobbyRoomScreenUi(
  application: AppBase,
  handlers: LobbyRoomSceneHandlers,
): LobbyRoomScreenUiSetup {
  const graphicsDevice = application.graphicsDevice;
  const screenRoot = createScreenRoot(application);

  const background = new Entity('lobby-room-background');
  background.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0, 0, 1, 1),
    pivot: new Vec2(0, 0),
    width: SCREEN_UI_REFERENCE_WIDTH_PX,
    height: SCREEN_UI_REFERENCE_HEIGHT_PX,
    color: Color.WHITE,
    useInput: false,
  });
  screenRoot.addChild(background);
  setElementSolidTexture(graphicsDevice, background, SCREEN_UI_BACKGROUND_COLOR_HEX);

  const lobbyPanel = createPanelBackground(screenRoot, graphicsDevice, 'lobby-panel', 720, 620);
  lobbyPanel.setLocalPosition(0, 0, 0);
  const roomPanel = createPanelBackground(screenRoot, graphicsDevice, 'room-panel', 820, 640);
  roomPanel.setLocalPosition(0, 0, 0);
  const connectingPanel = createPanelBackground(
    screenRoot,
    graphicsDevice,
    'connecting-panel',
    520,
    200,
  );
  connectingPanel.setLocalPosition(0, 0, 0);
  const errorPanel = createPanelBackground(screenRoot, graphicsDevice, 'error-panel', 620, 280);
  errorPanel.setLocalPosition(0, 0, 0);
  roomPanel.enabled = false;
  connectingPanel.enabled = false;
  errorPanel.enabled = false;

  const lobbyTitle = new Entity('lobby-title');
  lobbyPanel.addChild(lobbyTitle);
  lobbyTitle.setLocalPosition(0, 250, 0);
  lobbyTitle.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 400,
    height: 48,
    useInput: false,
  });

  const lobbyErrorText = new Entity('lobby-error');
  lobbyPanel.addChild(lobbyErrorText);
  lobbyErrorText.setLocalPosition(0, -270, 0);
  lobbyErrorText.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 600,
    height: 40,
    useInput: false,
  });

  const rulesetGroup = new Entity('ruleset-group');
  lobbyPanel.addChild(rulesetGroup);
  rulesetGroup.setLocalPosition(-200, 120, 0);
  const rulesetButtons: ScreenButtonSlot[] = [];

  const createRoomButton = createScreenButton(
    lobbyPanel,
    graphicsDevice,
    'Create room',
    new Vec3(200, 180, 0),
  );
  const joinRoomButton = createScreenButton(
    lobbyPanel,
    graphicsDevice,
    'Join room',
    new Vec3(200, -60, 0),
  );

  const joinField = createScreenButton(lobbyPanel, graphicsDevice, '00000', new Vec3(200, 40, 0));
  joinField.onClick = () => {
    isJoinFieldFocused = !isJoinFieldFocused;
    handlers.onJoinFieldFocusChange(isJoinFieldFocused);
    refreshJoinFieldTexture(cachedJoinRoomId);
  };

  const numpadButtons: ScreenButtonSlot[] = [];
  const numpadLayout = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clr', '0', 'Bksp'];
  const numpadStartX = 200;
  const numpadStartY = -120;
  for (let index = 0; index < numpadLayout.length; index += 1) {
    const column = index % 3;
    const row = Math.floor(index / 3);
    const digitLabel = numpadLayout[index]!;
    const button = createScreenButton(
      lobbyPanel,
      graphicsDevice,
      digitLabel,
      new Vec3(
        numpadStartX + (column - 1) * (SCREEN_UI_BUTTON_MIN_WIDTH_PX + SCREEN_UI_BUTTON_GAP_PX),
        numpadStartY - row * (SCREEN_UI_BUTTON_HEIGHT_PX + SCREEN_UI_BUTTON_GAP_PX),
        0,
      ),
    );
    numpadButtons.push(button);
  }

  const roomTitle = new Entity('room-title');
  roomPanel.addChild(roomTitle);
  roomTitle.setLocalPosition(0, 270, 0);
  roomTitle.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 600,
    height: 48,
    useInput: false,
  });

  const roomSubtitle = new Entity('room-subtitle');
  roomPanel.addChild(roomSubtitle);
  roomSubtitle.setLocalPosition(0, 220, 0);
  roomSubtitle.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 700,
    height: 40,
    useInput: false,
  });

  const roomBanner = new Entity('room-banner');
  roomPanel.addChild(roomBanner);
  roomBanner.setLocalPosition(0, 170, 0);
  roomBanner.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 600,
    height: 36,
    useInput: false,
  });

  const seatRowLabels: Entity[] = [];
  const seatActionButtons: ScreenButtonSlot[] = [];
  for (let seatIndex = 0; seatIndex < 4; seatIndex += 1) {
    const rowY = 80 - seatIndex * 56;
    const labelEntity = new Entity(`seat-label-${seatIndex}`);
    roomPanel.addChild(labelEntity);
    labelEntity.setLocalPosition(-120, rowY, 0);
    labelEntity.addComponent(PlayCanvasEntityComponentName.Element, {
      type: ELEMENTTYPE_IMAGE,
      anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
      pivot: new Vec2(0.5, 0.5),
      width: 420,
      height: 40,
      useInput: false,
    });
    seatRowLabels.push(labelEntity);
    const actionButton = createScreenButton(
      roomPanel,
      graphicsDevice,
      'Seat action',
      new Vec3(260, rowY, 0),
    );
    seatActionButtons.push(actionButton);
  }

  const readyButton = createScreenButton(
    roomPanel,
    graphicsDevice,
    'Ready',
    new Vec3(-180, -250, 0),
  );
  const cancelReadyButton = createScreenButton(
    roomPanel,
    graphicsDevice,
    'Cancel ready',
    new Vec3(-180, -250, 0),
  );
  const startHandButton = createScreenButton(
    roomPanel,
    graphicsDevice,
    'Start hand',
    new Vec3(20, -250, 0),
  );
  const leaveRoomButton = createScreenButton(
    roomPanel,
    graphicsDevice,
    'Leave room',
    new Vec3(240, -250, 0),
  );

  const connectingText = new Entity('connecting-text');
  connectingPanel.addChild(connectingText);
  connectingText.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 480,
    height: 48,
    useInput: false,
  });

  const errorText = new Entity('error-text');
  errorPanel.addChild(errorText);
  errorText.setLocalPosition(0, 40, 0);
  errorText.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: 560,
    height: 80,
    useInput: false,
  });
  const backToLobbyButton = createScreenButton(
    errorPanel,
    graphicsDevice,
    'Back to lobby',
    new Vec3(0, -60, 0),
  );
  backToLobbyButton.onClick = () => {
    handlers.onNavigateLobby();
  };

  let isJoinFieldFocused = false;
  let cachedJoinRoomId = '';

  function refreshJoinFieldTexture(joinRoomId: string): void {
    const displayLabel = joinRoomId.length > 0 ? joinRoomId : 'Room number';
    const borderHex = isJoinFieldFocused
      ? SCREEN_UI_BUTTON_SELECTED_COLOR_HEX
      : SCREEN_UI_JOIN_FIELD_BORDER_HEX;
    joinField.entity.name = displayLabel;
    setButtonTexture(graphicsDevice, joinField, displayLabel, borderHex);
  }

  function applyJoinRoomId(nextJoinRoomId: string): void {
    cachedJoinRoomId = nextJoinRoomId;
    handlers.onJoinRoomIdChange(nextJoinRoomId);
    refreshJoinFieldTexture(nextJoinRoomId);
  }

  createRoomButton.onClick = () => {
    handlers.onCreateRoom();
  };
  joinRoomButton.onClick = () => {
    handlers.onJoinRoom();
  };

  for (let index = 0; index < numpadButtons.length; index += 1) {
    const button = numpadButtons[index]!;
    const digitLabel = numpadLayout[index]!;
    button.onClick = () => {
      if (digitLabel === 'Clr') {
        applyJoinRoomId(getJoinRoomIdAfterClear());
        return;
      }
      if (digitLabel === 'Bksp') {
        applyJoinRoomId(getJoinRoomIdAfterBackspace(cachedJoinRoomId));
        return;
      }
      applyJoinRoomId(getJoinRoomIdAfterDigit(cachedJoinRoomId, digitLabel));
    };
  }

  readyButton.onClick = () => {
    handlers.onReady();
  };
  cancelReadyButton.onClick = () => {
    handlers.onCancelReady();
  };
  startHandButton.onClick = () => {
    handlers.onStartMatch();
  };
  leaveRoomButton.onClick = () => {
    handlers.onLeaveRoom();
  };

  function setButtonEnabled(slot: ScreenButtonSlot, isEnabled: boolean, label: string): void {
    slot.isEnabled = isEnabled;
    slot.entity.enabled = isEnabled;
    if (!isEnabled) {
      slot.onClick = undefined;
      setButtonTexture(graphicsDevice, slot, label, SCREEN_UI_BUTTON_DISABLED_COLOR_HEX);
      return;
    }
    setButtonTexture(graphicsDevice, slot, label, SCREEN_UI_BUTTON_COLOR_HEX);
  }

  function hostActionLabel(kind: LobbyRoomSeatHostActionKind): string | undefined {
    switch (kind) {
      case LobbyRoomSeatHostActionKind.None:
        return undefined;
      case LobbyRoomSeatHostActionKind.AddCpu:
        return 'Add CPU';
      case LobbyRoomSeatHostActionKind.RemoveCpu:
        return 'Remove CPU';
      case LobbyRoomSeatHostActionKind.KickPlayer:
        return 'Remove player';
      default: {
        const exhaustive: never = kind;
        return exhaustive;
      }
    }
  }

  function setViewModel(viewModel: LobbyRoomViewModel): void {
    lobbyPanel.enabled = viewModel.kind === LobbyRoomScreenKind.Lobby;
    roomPanel.enabled = viewModel.kind === LobbyRoomScreenKind.Room;
    connectingPanel.enabled = viewModel.kind === LobbyRoomScreenKind.RoomConnecting;
    errorPanel.enabled = viewModel.kind === LobbyRoomScreenKind.RoomError;

    if (viewModel.kind === LobbyRoomScreenKind.Lobby) {
      setTextEntityTexture(
        lobbyTitle,
        graphicsDevice,
        'Lobby',
        ScreenLabelTextureStyle.Title,
        SCREEN_UI_TEXT_COLOR_HEX,
        400,
      );
      cachedJoinRoomId = viewModel.joinRoomId;
      refreshJoinFieldTexture(viewModel.joinRoomId);

      while (rulesetButtons.length < viewModel.rulesetOptions.length) {
        const optionIndex = rulesetButtons.length;
        const rulesetButton = createScreenButton(
          rulesetGroup,
          graphicsDevice,
          `Ruleset ${optionIndex}`,
          new Vec3(0, -optionIndex * (SCREEN_UI_BUTTON_HEIGHT_PX + 8), 0),
        );
        rulesetButtons.push(rulesetButton);
      }
      for (let optionIndex = 0; optionIndex < rulesetButtons.length; optionIndex += 1) {
        const button = rulesetButtons[optionIndex]!;
        const option = viewModel.rulesetOptions[optionIndex];
        if (option === undefined) {
          button.entity.enabled = false;
          continue;
        }
        button.entity.enabled = true;
        button.entity.name = option.displayName;
        const backgroundHex = option.isSelected
          ? SCREEN_UI_BUTTON_SELECTED_COLOR_HEX
          : SCREEN_UI_BUTTON_COLOR_HEX;
        setButtonTexture(graphicsDevice, button, option.displayName, backgroundHex);
        button.isEnabled = !viewModel.isBusy;
        const rulesetWireId = option.rulesetWireId;
        button.onClick = viewModel.isBusy
          ? undefined
          : () => {
              handlers.onSelectRulesetWireId(rulesetWireId);
            };
      }

      const isLobbyBusy = viewModel.isBusy;
      setButtonEnabled(createRoomButton, !isLobbyBusy, 'Create room');
      createRoomButton.onClick = isLobbyBusy ? undefined : () => handlers.onCreateRoom();
      setButtonEnabled(joinRoomButton, !isLobbyBusy, 'Join room');
      joinRoomButton.onClick = isLobbyBusy ? undefined : () => handlers.onJoinRoom();

      for (const numpadButton of numpadButtons) {
        numpadButton.isEnabled = !isLobbyBusy;
        numpadButton.entity.enabled = !isLobbyBusy;
      }

      if (viewModel.formStatus.kind === LobbyRoomFormStatusKind.Error) {
        lobbyErrorText.enabled = true;
        setTextEntityTexture(
          lobbyErrorText,
          graphicsDevice,
          viewModel.formStatus.message,
          ScreenLabelTextureStyle.Error,
          SCREEN_UI_ERROR_COLOR_HEX,
          640,
        );
      } else {
        lobbyErrorText.enabled = false;
      }
      return;
    }

    if (viewModel.kind === LobbyRoomScreenKind.RoomConnecting) {
      setTextEntityTexture(
        connectingText,
        graphicsDevice,
        `Connecting to room ${viewModel.roomId}…`,
        ScreenLabelTextureStyle.Body,
        SCREEN_UI_TEXT_COLOR_HEX,
        480,
      );
      return;
    }

    if (viewModel.kind === LobbyRoomScreenKind.RoomError) {
      setTextEntityTexture(
        errorText,
        graphicsDevice,
        viewModel.message,
        ScreenLabelTextureStyle.Error,
        SCREEN_UI_ERROR_COLOR_HEX,
        560,
      );
      return;
    }

    if (viewModel.kind === LobbyRoomScreenKind.Room) {
      setTextEntityTexture(
        roomTitle,
        graphicsDevice,
        `Room ${viewModel.roomId}`,
        ScreenLabelTextureStyle.Title,
        SCREEN_UI_TEXT_COLOR_HEX,
        600,
      );
      setTextEntityTexture(
        roomSubtitle,
        graphicsDevice,
        `${viewModel.rulesetDisplayName} · ${viewModel.phaseLine}`,
        ScreenLabelTextureStyle.Body,
        SCREEN_UI_MUTED_TEXT_COLOR_HEX,
        700,
      );
      if (viewModel.isReadyToStartBannerShown) {
        roomBanner.enabled = true;
        setTextEntityTexture(
          roomBanner,
          graphicsDevice,
          'Everyone is ready — host can start the hand.',
          ScreenLabelTextureStyle.Body,
          SCREEN_UI_TEXT_COLOR_HEX,
          600,
        );
      } else {
        roomBanner.enabled = false;
      }

      for (let seatIndex = 0; seatIndex < seatRowLabels.length; seatIndex += 1) {
        const row = viewModel.seatRows[seatIndex];
        const labelEntity = seatRowLabels[seatIndex]!;
        const actionButton = seatActionButtons[seatIndex]!;
        if (row === undefined) {
          labelEntity.enabled = false;
          actionButton.entity.enabled = false;
          continue;
        }
        labelEntity.enabled = true;
        setTextEntityTexture(
          labelEntity,
          graphicsDevice,
          row.label,
          ScreenLabelTextureStyle.Body,
          SCREEN_UI_TEXT_COLOR_HEX,
          440,
        );
        const actionLabel = hostActionLabel(row.hostActionKind);
        if (actionLabel === undefined) {
          actionButton.entity.enabled = false;
          continue;
        }
        actionButton.entity.enabled = true;
        actionButton.entity.name = actionLabel;
        setButtonTexture(graphicsDevice, actionButton, actionLabel, SCREEN_UI_BUTTON_COLOR_HEX);
        actionButton.isEnabled = true;
        const wireSeatIndex = row.wireSeatIndex;
        const hostActionKind = row.hostActionKind;
        actionButton.onClick = () => {
          switch (hostActionKind) {
            case LobbyRoomSeatHostActionKind.AddCpu:
              handlers.onAssignCpu(wireSeatIndex);
              break;
            case LobbyRoomSeatHostActionKind.RemoveCpu:
              handlers.onUnassignCpu(wireSeatIndex);
              break;
            case LobbyRoomSeatHostActionKind.KickPlayer:
              handlers.onKickPlayer(wireSeatIndex);
              break;
            case LobbyRoomSeatHostActionKind.None:
              break;
            default: {
              const exhaustive: never = hostActionKind;
              return exhaustive;
            }
          }
        };
      }

      readyButton.entity.enabled = viewModel.isReadyButtonShown;
      cancelReadyButton.entity.enabled = viewModel.isCancelReadyButtonShown;
      startHandButton.entity.enabled = viewModel.isStartHandButtonShown;
      leaveRoomButton.entity.enabled = viewModel.isLeaveRoomButtonShown;
    }
  }

  return {
    setViewModel,
    isJoinFieldFocused: () => isJoinFieldFocused,
    applyKeyboardDigit: (digit: string) => {
      applyJoinRoomId(getJoinRoomIdAfterDigit(cachedJoinRoomId, digit));
    },
    applyKeyboardBackspace: () => {
      applyJoinRoomId(getJoinRoomIdAfterBackspace(cachedJoinRoomId));
    },
  };
}
