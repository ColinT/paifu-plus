import {
  Application,
  FILLMODE_NONE,
  RESOLUTION_AUTO,
  TouchDevice,
  Mouse,
  ElementInput,
} from 'playcanvas';
import { createLobbyRoomUiCamera } from './lobby-room/create-lobby-room-ui-camera.js';

export type HomeBackdropSceneHandle = {
  readonly destroy: () => void;
};

/** Solid menu backdrop (lobby shell color) for HTML-overlay pages — no 3D table. */
export function createHomeBackdropScene(canvas: HTMLCanvasElement): HomeBackdropSceneHandle {
  const app = new Application(canvas, {
    mouse: new Mouse(canvas),
    touch: new TouchDevice(canvas),
    elementInput: new ElementInput(canvas, { useMouse: true, useTouch: true, useXr: false }),
    graphicsDeviceOptions: { antialias: true, alpha: false, preserveDrawingBuffer: false },
  });
  app.setCanvasFillMode(FILLMODE_NONE);
  app.setCanvasResolution(RESOLUTION_AUTO);
  app.start();

  createLobbyRoomUiCamera(app);

  const resizeCanvasToElement = (): void => {
    const width = Math.max(1, Math.floor(canvas.clientWidth));
    const height = Math.max(1, Math.floor(canvas.clientHeight));
    app.resizeCanvas(width, height);
  };
  resizeCanvasToElement();
  const resizeObserver = new ResizeObserver(() => {
    resizeCanvasToElement();
  });
  resizeObserver.observe(canvas);

  return {
    destroy: () => {
      resizeObserver.disconnect();
      app.destroy();
    },
  };
}
