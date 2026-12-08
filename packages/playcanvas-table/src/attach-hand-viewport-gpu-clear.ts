import {
  type AppBase,
  type CameraComponent,
  CLEARFLAG_COLOR,
  CLEARFLAG_DEPTH,
  type Entity,
} from 'playcanvas';
import { HAND_CAMERA_VIEWPORT_RECT, HAND_VIEWPORT_CLEAR_COLOR } from './create-hand-layer.js';

type GfxDeviceWithScissor = {
  readonly width: number;
  readonly height: number;
  setScissor(x: number, y: number, width: number, height: number): void;
  clear(clearOptions: {
    readonly color: import('playcanvas').Color;
    readonly depth: number;
    readonly flags: number;
  }): void;
};

export function attachHandViewportGpuClear(
  application: AppBase,
  handCameraEntity: Entity,
): () => void {
  const handCameraComponent = handCameraEntity.camera;
  if (handCameraComponent === undefined) {
    return () => undefined;
  }

  const onPreRender = (cameraComponent: CameraComponent): void => {
    if (cameraComponent !== handCameraComponent) {
      return;
    }
    const device = application.graphicsDevice as unknown as GfxDeviceWithScissor;
    const width = device.width;
    const height = device.height;
    const scissorX = Math.floor(HAND_CAMERA_VIEWPORT_RECT.x * width);
    const scissorY = Math.floor(HAND_CAMERA_VIEWPORT_RECT.y * height);
    const scissorW = Math.max(1, Math.ceil(HAND_CAMERA_VIEWPORT_RECT.z * width));
    const scissorH = Math.max(1, Math.ceil(HAND_CAMERA_VIEWPORT_RECT.w * height));
    device.setScissor(scissorX, scissorY, scissorW, scissorH);
    device.clear({
      color: HAND_VIEWPORT_CLEAR_COLOR,
      depth: 1,
      flags: CLEARFLAG_COLOR | CLEARFLAG_DEPTH,
    });
    device.setScissor(0, 0, width, height);
  };

  application.scene.on('prerender', onPreRender);
  return () => {
    application.scene.off('prerender', onPreRender);
  };
}
