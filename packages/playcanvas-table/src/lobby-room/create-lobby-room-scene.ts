import {
  Application,
  ElementInput,
  FILLMODE_NONE,
  Keyboard,
  Mouse,
  RESOLUTION_AUTO,
  TouchDevice,
} from 'playcanvas';
import { createLobbyRoomUiCamera } from './create-lobby-room-ui-camera.js';
import { createLobbyRoomScreenUi } from './create-lobby-room-screen-ui.js';
import type { LobbyRoomSceneHandlers } from './lobby-room-scene-handlers.js';
import type { LobbyRoomViewModel } from './lobby-room-view-model.js';

export type LobbyRoomSceneOptions = {
  readonly canvas: HTMLCanvasElement;
  readonly handlers: LobbyRoomSceneHandlers;
};

export type LobbyRoomSceneHandle = {
  readonly setViewModel: (viewModel: LobbyRoomViewModel) => void;
  readonly destroy: () => void;
};

export function createLobbyRoomScene(options: LobbyRoomSceneOptions): LobbyRoomSceneHandle {
  const canvas = options.canvas;
  const keyboard = new Keyboard(window);
  const app = new Application(canvas, {
    mouse: new Mouse(canvas),
    touch: new TouchDevice(canvas),
    keyboard,
    elementInput: new ElementInput(canvas, { useMouse: true, useTouch: true, useXr: false }),
    graphicsDeviceOptions: { antialias: true, alpha: false, preserveDrawingBuffer: false },
  });
  app.setCanvasFillMode(FILLMODE_NONE);
  app.setCanvasResolution(RESOLUTION_AUTO);
  app.start();

  createLobbyRoomUiCamera(app);
  const screenUi = createLobbyRoomScreenUi(app, options.handlers);

  const keyDownHandler = (event: KeyboardEvent): void => {
    if (!screenUi.isJoinFieldFocused()) {
      return;
    }
    if (event.key >= '0' && event.key <= '9') {
      screenUi.applyKeyboardDigit(event.key);
      event.preventDefault();
      return;
    }
    if (event.key === 'Backspace') {
      screenUi.applyKeyboardBackspace();
      event.preventDefault();
    }
  };

  keyboard.on(Keyboard.EVENT_KEYDOWN, keyDownHandler);

  return {
    setViewModel: (viewModel: LobbyRoomViewModel) => {
      screenUi.setViewModel(viewModel);
    },
    destroy: () => {
      keyboard.off(Keyboard.EVENT_KEYDOWN, keyDownHandler);
      app.destroy();
    },
  };
}
