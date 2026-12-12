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
 * Low-poly rhomboid (diamond footprint, four corners pointing north/east/south/west) extruded
 * into a thin prism: flat top and bottom diamond faces plus four slanted side walls, each a
 * single flat-shaded quad. Built the same way as {@link createBeveledDiscardTileMeshes} — a
 * manual triangle soup with per-face normals, not a shared-vertex mesh.
 */
export function createRhomboidIndicatorMesh(
  device: GraphicsDevice,
  pointToPointWidth: number,
  pointToPointDepth: number,
  thickness: number,
): Mesh {
  const halfWidth = pointToPointWidth * 0.5;
  const halfDepth = pointToPointDepth * 0.5;

  const topNorth = new Vec3(0, thickness, -halfDepth);
  const topEast = new Vec3(halfWidth, thickness, 0);
  const topSouth = new Vec3(0, thickness, halfDepth);
  const topWest = new Vec3(-halfWidth, thickness, 0);
  const bottomNorth = new Vec3(0, 0, -halfDepth);
  const bottomEast = new Vec3(halfWidth, 0, 0);
  const bottomSouth = new Vec3(0, 0, halfDepth);
  const bottomWest = new Vec3(-halfWidth, 0, 0);

  const positions: number[] = [];
  const normals: number[] = [];

  // Top diamond (normal +Y).
  pushFlatTriangle(positions, normals, topNorth, topSouth, topEast);
  pushFlatTriangle(positions, normals, topNorth, topWest, topSouth);

  // Bottom diamond (normal -Y).
  pushFlatTriangle(positions, normals, bottomNorth, bottomEast, bottomSouth);
  pushFlatTriangle(positions, normals, bottomNorth, bottomSouth, bottomWest);

  // Four slanted side walls, going north -> east -> south -> west -> north.
  const corners: readonly [top: Vec3, bottom: Vec3][] = [
    [topNorth, bottomNorth],
    [topEast, bottomEast],
    [topSouth, bottomSouth],
    [topWest, bottomWest],
  ];
  for (let cornerIndex = 0; cornerIndex < corners.length; cornerIndex += 1) {
    const [topCurrent, bottomCurrent] = corners[cornerIndex]!;
    const [topNext, bottomNext] = corners[(cornerIndex + 1) % corners.length]!;
    pushFlatTriangle(positions, normals, topCurrent, topNext, bottomNext);
    pushFlatTriangle(positions, normals, topCurrent, bottomNext, bottomCurrent);
  }

  const indices = Array.from({ length: positions.length / 3 }, (_entry, index) => index);
  const mesh = new Mesh(device);
  mesh.setPositions(positions, 3);
  mesh.setNormals(normals, 3);
  mesh.setIndices(indices);
  mesh.update();
  return mesh;
}
