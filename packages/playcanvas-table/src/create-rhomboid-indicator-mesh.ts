import { Mesh, Vec3, type GraphicsDevice } from 'playcanvas';

/** One face's three vertices, pushed with a single flat-shaded normal for a faceted look. */
function pushFlatTriangle(
  positions: number[],
  normals: number[],
  first: Vec3,
  second: Vec3,
  third: Vec3,
): void {
  const firstEdge = new Vec3().sub2(second, first);
  const secondEdge = new Vec3().sub2(third, first);
  const normal = new Vec3().cross(firstEdge, secondEdge).normalize();
  for (const vertex of [first, second, third]) {
    positions.push(vertex.x, vertex.y, vertex.z);
    normals.push(normal.x, normal.y, normal.z);
  }
}

/**
 * Low-poly rhomboid (diamond silhouette, standing upright with its long axis vertical: points at
 * top/bottom/left/right) extruded into a thin prism along the depth (Z) axis: flat front and back
 * diamond faces plus four slanted side walls, each a single flat-shaded quad. Built the same way
 * as {@link createBeveledDiscardTileMeshes} — a manual triangle soup with per-face normals, not a
 * shared-vertex mesh.
 */
export function createRhomboidIndicatorMesh(
  device: GraphicsDevice,
  width: number,
  height: number,
  thickness: number,
): Mesh {
  const halfWidth = width * 0.5;
  const halfHeight = height * 0.5;
  const halfThickness = thickness * 0.5;

  const topFront = new Vec3(0, halfHeight, halfThickness);
  const rightFront = new Vec3(halfWidth, 0, halfThickness);
  const bottomFront = new Vec3(0, -halfHeight, halfThickness);
  const leftFront = new Vec3(-halfWidth, 0, halfThickness);
  const topBack = new Vec3(0, halfHeight, -halfThickness);
  const rightBack = new Vec3(halfWidth, 0, -halfThickness);
  const bottomBack = new Vec3(0, -halfHeight, -halfThickness);
  const leftBack = new Vec3(-halfWidth, 0, -halfThickness);

  const positions: number[] = [];
  const normals: number[] = [];

  // Front diamond (normal +Z).
  pushFlatTriangle(positions, normals, topFront, bottomFront, rightFront);
  pushFlatTriangle(positions, normals, topFront, leftFront, bottomFront);

  // Back diamond (normal -Z).
  pushFlatTriangle(positions, normals, topBack, rightBack, bottomBack);
  pushFlatTriangle(positions, normals, topBack, bottomBack, leftBack);

  // Four slanted side walls, going top -> right -> bottom -> left -> top.
  const corners: readonly [front: Vec3, back: Vec3][] = [
    [topFront, topBack],
    [rightFront, rightBack],
    [bottomFront, bottomBack],
    [leftFront, leftBack],
  ];
  for (let cornerIndex = 0; cornerIndex < corners.length; cornerIndex += 1) {
    const [frontCurrent, backCurrent] = corners[cornerIndex]!;
    const [frontNext, backNext] = corners[(cornerIndex + 1) % corners.length]!;
    pushFlatTriangle(positions, normals, frontCurrent, frontNext, backNext);
    pushFlatTriangle(positions, normals, frontCurrent, backNext, backCurrent);
  }

  const indices = Array.from({ length: positions.length / 3 }, (_entry, index) => index);
  const mesh = new Mesh(device);
  mesh.setPositions(positions, 3);
  mesh.setNormals(normals, 3);
  mesh.setIndices(indices);
  mesh.update();
  return mesh;
}
