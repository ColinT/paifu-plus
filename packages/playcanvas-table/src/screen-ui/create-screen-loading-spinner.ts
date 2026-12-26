import {
  ELEMENTTYPE_IMAGE,
  Entity,
  PIXELFORMAT_RGBA8,
  Texture,
  Vec2,
  Vec3,
  Vec4,
  type AppBase,
  type GraphicsDevice,
} from 'playcanvas';
import { PlayCanvasEntityComponentName } from '../playcanvas-entity-component-name.js';
import { setTileFaceTextureSampling } from '../set-tile-face-texture-sampling.js';
import {
  SCREEN_UI_LOADING_SPINNER_SIZE_PX,
  SCREEN_UI_TEXT_COLOR_HEX,
} from './screen-ui-dimensions.js';

const SPINNER_TEXTURE_SIZE_PX = 64;
const SPINNER_ROTATION_DEGREES_PER_SECOND = 220;

export type ScreenLoadingSpinner = {
  readonly entity: Entity;
  setVisible(isVisible: boolean): void;
  destroy(): void;
};

function createScreenLoadingSpinnerTexture(
  graphicsDevice: GraphicsDevice,
  colorHex: string,
): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = SPINNER_TEXTURE_SIZE_PX;
  canvas.height = SPINNER_TEXTURE_SIZE_PX;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for loading spinner textures');
  }

  const center = SPINNER_TEXTURE_SIZE_PX / 2;
  const radius = center - 8;
  context.clearRect(0, 0, SPINNER_TEXTURE_SIZE_PX, SPINNER_TEXTURE_SIZE_PX);
  context.lineWidth = 5;
  context.lineCap = 'round';
  context.strokeStyle = '#ffffff22';
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = colorHex;
  context.beginPath();
  context.arc(center, center, radius, -Math.PI / 2, Math.PI * 0.85);
  context.stroke();

  const texture = new Texture(graphicsDevice, {
    width: SPINNER_TEXTURE_SIZE_PX,
    height: SPINNER_TEXTURE_SIZE_PX,
    format: PIXELFORMAT_RGBA8,
    mipmaps: false,
  });
  texture.setSource(canvas);
  setTileFaceTextureSampling(texture, graphicsDevice);
  return texture;
}

export function createScreenLoadingSpinner(
  application: AppBase,
  parent: Entity,
  options: {
    readonly position: Vec3;
    readonly sizePx?: number;
    readonly colorHex?: string;
  },
): ScreenLoadingSpinner {
  const graphicsDevice = application.graphicsDevice;
  const sizePx = options.sizePx ?? SCREEN_UI_LOADING_SPINNER_SIZE_PX;
  const colorHex = options.colorHex ?? SCREEN_UI_TEXT_COLOR_HEX;
  const texture = createScreenLoadingSpinnerTexture(graphicsDevice, colorHex);

  const entity = new Entity('loading-spinner');
  parent.addChild(entity);
  entity.setLocalPosition(options.position);
  entity.addComponent(PlayCanvasEntityComponentName.Element, {
    type: ELEMENTTYPE_IMAGE,
    anchor: new Vec4(0.5, 0.5, 0.5, 0.5),
    pivot: new Vec2(0.5, 0.5),
    width: sizePx,
    height: sizePx,
    texture,
    useInput: false,
  });
  entity.enabled = false;

  let isSpinning = false;
  let angleDegrees = 0;

  const onUpdate = (deltaSeconds: number): void => {
    if (!isSpinning || !entity.enabled) {
      return;
    }
    angleDegrees = (angleDegrees + deltaSeconds * SPINNER_ROTATION_DEGREES_PER_SECOND) % 360;
    entity.setLocalEulerAngles(0, 0, angleDegrees);
  };
  application.on('update', onUpdate);

  return {
    entity,
    setVisible(isVisible: boolean) {
      isSpinning = isVisible;
      entity.enabled = isVisible;
      if (!isVisible) {
        angleDegrees = 0;
        entity.setLocalEulerAngles(0, 0, 0);
      }
    },
    destroy() {
      application.off('update', onUpdate);
      texture.destroy();
      entity.destroy();
    },
  };
}
