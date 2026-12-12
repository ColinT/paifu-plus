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
 * Low-poly square bipyramid: a true square equator (same extent on X and Z, points toward
 * +X, +Z, -X, -Z) with one apex standing straight up (+Y) and one straight down (-Y) — two square
 * pyramids glued base-to-base. `width` sizes the square base (point-to-point, both axes equally);
 * `height` is the top-to-bottom apex-to-apex extent. Unlike a flat extruded prism, every one of
 * its eight faces is visible and foreshortens correctly from any camera angle, so it reads as a
 * solid 3D marker without needing to billboard. Built the same way as
 * {@link createBeveledDiscardTileMeshes} — a manual triangle soup with per-face normals, not a
 * shared-vertex mesh.
 */
export function createSquareBipyramidIndicatorMesh(
  device: GraphicsDevice,
  width: number,
  height: number,
): Mesh {
  const halfBaseExtent = width * 0.5;
  const halfHeight = height * 0.5;

  const apexTop = new Vec3(0, halfHeight, 0);
  const apexBottom = new Vec3(0, -halfHeight, 0);
  const equatorFront = new Vec3(0, 0, halfBaseExtent);
  const equatorRight = new Vec3(halfBaseExtent, 0, 0);
  const equatorBack = new Vec3(0, 0, -halfBaseExtent);
  const equatorLeft = new Vec3(-halfBaseExtent, 0, 0);

  const equatorInOrder: readonly Vec3[] = [equatorFront, equatorRight, equatorBack, equatorLeft];

  const positions: number[] = [];
  const normals: number[] = [];

  for (let cornerIndex = 0; cornerIndex < equatorInOrder.length; cornerIndex += 1) {
    const current = equatorInOrder[cornerIndex]!;
    const next = equatorInOrder[(cornerIndex + 1) % equatorInOrder.length]!;
    pushFlatTriangle(positions, normals, apexTop, current, next);
    pushFlatTriangle(positions, normals, apexBottom, next, current);
  }

  const indices = Array.from({ length: positions.length / 3 }, (_entry, index) => index);
  const mesh = new Mesh(device);
  mesh.setPositions(positions, 3);
  mesh.setNormals(normals, 3);
  mesh.setIndices(indices);
  mesh.update();
  return mesh;
}
