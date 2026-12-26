import { Color, Entity, LAYERID_UI, type AppBase } from 'playcanvas';
import { PlayCanvasEntityComponentName } from '../playcanvas-entity-component-name.js';
import { SCREEN_UI_BACKGROUND_COLOR_HEX } from '../screen-ui/screen-ui-dimensions.js';

function hexToColor(hex: string): Color {
  const normalized = hex.replace('#', '');
  const red = parseInt(normalized.slice(0, 2), 16) / 255;
  const green = parseInt(normalized.slice(2, 4), 16) / 255;
  const blue = parseInt(normalized.slice(4, 6), 16) / 255;
  return new Color(red, green, blue, 1);
}

/** Screen-space {@link ElementComponent} UI requires a camera that draws {@link LAYERID_UI}. */
export function createLobbyRoomUiCamera(app: AppBase): Entity {
  const cameraEntity = new Entity('lobby-room-ui-camera');
  cameraEntity.addComponent(PlayCanvasEntityComponentName.Camera, {
    clearColor: hexToColor(SCREEN_UI_BACKGROUND_COLOR_HEX),
    nearClip: 0.1,
    farClip: 1000,
    priority: 0,
  });
  app.root.addChild(cameraEntity);
  const cameraComponent = cameraEntity.camera;
  if (cameraComponent === undefined) {
    throw new Error('Lobby room UI camera is missing a camera component');
  }
  cameraComponent.layers = [LAYERID_UI];
  return cameraEntity;
}
