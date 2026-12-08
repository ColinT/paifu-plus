import { type Entity, Vec3 } from 'playcanvas';
import { TABLE_CAMERA_FOV, TABLE_CAMERA_POSITION } from './table-world-layout.js';

export enum TableCameraViewKind {
  Default = 'default',
  TopDown = 'top_down',
}

const TABLE_CAMERA_TOP_DOWN_HEIGHT = 9.5;

export type TableCameraViewController = {
  readonly getKind: () => TableCameraViewKind;
  readonly setKind: (kind: TableCameraViewKind) => void;
  readonly subscribe: (listener: () => void) => () => void;
};

export function createTableCameraViewController(
  initialKind: TableCameraViewKind = TableCameraViewKind.Default,
): TableCameraViewController {
  let kind = initialKind;
  const listeners = new Set<() => void>();

  return {
    getKind: () => kind,
    setKind: (nextKind) => {
      if (kind === nextKind) {
        return;
      }
      kind = nextKind;
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function applyTableCameraViewKind(tableCamera: Entity, viewKind: TableCameraViewKind): void {
  if (viewKind === TableCameraViewKind.TopDown) {
    tableCamera.setPosition(0, TABLE_CAMERA_TOP_DOWN_HEIGHT, 0);
    tableCamera.lookAt(Vec3.ZERO);
    const cameraComponent = tableCamera.camera;
    if (cameraComponent !== undefined) {
      cameraComponent.fov = 42;
    }
    return;
  }

  tableCamera.setPosition(
    TABLE_CAMERA_POSITION.x,
    TABLE_CAMERA_POSITION.y,
    TABLE_CAMERA_POSITION.z,
  );
  tableCamera.lookAt(Vec3.ZERO);
  const cameraComponent = tableCamera.camera;
  if (cameraComponent !== undefined) {
    cameraComponent.fov = TABLE_CAMERA_FOV;
  }
}
