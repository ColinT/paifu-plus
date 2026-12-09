import { Entity, StandardMaterial } from 'playcanvas';

export function getDiscardPondTileBodyMaterials(bodyEntity: Entity): {
  readonly caramelMaterial: StandardMaterial | undefined;
  readonly creamMaterial: StandardMaterial | undefined;
} {
  const bodyMeshInstances = bodyEntity.render?.meshInstances ?? [];
  const caramelMaterial = bodyMeshInstances[0]?.material;
  const creamMaterial = bodyMeshInstances[1]?.material;
  return {
    caramelMaterial: caramelMaterial instanceof StandardMaterial ? caramelMaterial : undefined,
    creamMaterial: creamMaterial instanceof StandardMaterial ? creamMaterial : undefined,
  };
}
