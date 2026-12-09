import { Entity, StandardMaterial } from 'playcanvas';

export function getDiscardPondTileBodyMaterials(tileRoot: Entity): {
  readonly caramelMaterial: StandardMaterial | undefined;
  readonly creamMaterial: StandardMaterial | undefined;
} {
  let bodyRender: Entity['render'] = undefined;
  for (const child of tileRoot.children) {
    if (child instanceof Entity && child.name === 'body') {
      bodyRender = child.render;
      break;
    }
  }
  const bodyMeshInstances = bodyRender?.meshInstances ?? [];
  const caramelMaterial = bodyMeshInstances[0]?.material;
  const creamMaterial = bodyMeshInstances[1]?.material;
  return {
    caramelMaterial: caramelMaterial instanceof StandardMaterial ? caramelMaterial : undefined,
    creamMaterial: creamMaterial instanceof StandardMaterial ? creamMaterial : undefined,
  };
}
