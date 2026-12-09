import { BoxGeometry, Mesh, Vec3, type GraphicsDevice } from 'playcanvas';
import { DISCARD_TILE_SIDE_CARAMEL_BAND_HEIGHT_FRACTION } from './tile-dimensions.js';
import type { RoundedPrismBandedWallMeshes } from './create-rounded-prism-mesh.js';

export type BeveledDiscardTileMeshes = RoundedPrismBandedWallMeshes & {
  /** Flat underside cap (normal -Y); faces up when the wall tile is flipped caramel-up. */
  readonly bottomMesh: Mesh;
};

function getSign(value: number): number {
  return value < 0 ? -1 : 1;
}

/**
 * Inset rounded box (bevel all edges), ported from three.js {@code RoundedBoxGeometry}.
 * Input box is axis-aligned, centered on the origin; output is translated so y ∈ [0, height].
 */
function buildBeveledBoxTriangleSoup(
  width: number,
  height: number,
  depth: number,
  radius: number,
  segmentCount: number,
): {
  readonly positions: number[];
  readonly normals: number[];
} {
  const halfWidth = width * 0.5;
  const halfHeight = height * 0.5;
  const halfDepth = depth * 0.5;
  const clampedRadius = Math.min(halfWidth, halfHeight, halfDepth, radius);
  const segmentDivisions = segmentCount * 2 + 1;

  const geometry = new BoxGeometry({
    halfExtents: new Vec3(halfWidth, halfHeight, halfDepth),
    widthSegments: segmentDivisions,
    lengthSegments: segmentDivisions,
    heightSegments: segmentDivisions,
    yOffset: 0,
  });
  geometry.calculateNormals();

  const positions: number[] = [];
  const normals: number[] = [];
  const indexList = geometry.indices ?? [];
  const sourcePositions = geometry.positions ?? [];
  const sourceNormals = geometry.normals ?? [];

  for (let index = 0; index < indexList.length; index += 1) {
    const vertexIndex = indexList[index]!;
    const positionOffset = vertexIndex * 3;
    positions.push(
      sourcePositions[positionOffset]!,
      sourcePositions[positionOffset + 1]!,
      sourcePositions[positionOffset + 2]!,
    );
    normals.push(
      sourceNormals[positionOffset]!,
      sourceNormals[positionOffset + 1]!,
      sourceNormals[positionOffset + 2]!,
    );
  }

  const innerHalfWidth = halfWidth - clampedRadius;
  const innerHalfHeight = halfHeight - clampedRadius;
  const innerHalfDepth = halfDepth - clampedRadius;
  const halfSegmentSize = 0.5 / segmentDivisions;

  for (let index = 0; index < positions.length; index += 3) {
    const positionX = positions[index]!;
    const positionY = positions[index + 1]!;
    const positionZ = positions[index + 2]!;

    const unitX = positionX / halfWidth;
    const unitY = positionY / halfHeight;
    const unitZ = positionZ / halfDepth;

    let normalX = unitX;
    let normalY = unitY;
    let normalZ = unitZ;
    normalX -= getSign(normalX) * halfSegmentSize;
    normalY -= getSign(normalY) * halfSegmentSize;
    normalZ -= getSign(normalZ) * halfSegmentSize;
    const normalLength = Math.hypot(normalX, normalY, normalZ);
    if (normalLength > 1e-8) {
      normalX /= normalLength;
      normalY /= normalLength;
      normalZ /= normalLength;
    }

    positions[index] = innerHalfWidth * getSign(unitX) + normalX * clampedRadius;
    positions[index + 1] = innerHalfHeight * getSign(unitY) + normalY * clampedRadius;
    positions[index + 2] = innerHalfDepth * getSign(unitZ) + normalZ * clampedRadius;

    normals[index] = normalX;
    normals[index + 1] = normalY;
    normals[index + 2] = normalZ;

    positions[index + 1] += halfHeight;
  }

  return { positions, normals };
}

type ShadedVertex = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
};

function getShadedVertex(positions: number[], normals: number[], offset: number): ShadedVertex {
  return {
    x: positions[offset]!,
    y: positions[offset + 1]!,
    z: positions[offset + 2]!,
    nx: normals[offset]!,
    ny: normals[offset + 1]!,
    nz: normals[offset + 2]!,
  };
}

function lerpShadedVertex(start: ShadedVertex, end: ShadedVertex, t: number): ShadedVertex {
  return {
    x: start.x + (end.x - start.x) * t,
    y: start.y + (end.y - start.y) * t,
    z: start.z + (end.z - start.z) * t,
    nx: start.nx + (end.nx - start.nx) * t,
    ny: start.ny + (end.ny - start.ny) * t,
    nz: start.nz + (end.nz - start.nz) * t,
  };
}

/** Clip one triangle at horizontal y = splitY; keep below or above the plane. */
function clipTriangleAtSplitY(
  first: ShadedVertex,
  second: ShadedVertex,
  third: ShadedVertex,
  splitY: number,
  keepBelow: boolean,
): ShadedVertex[][] {
  const polygon = [first, second, third];
  const clipped: ShadedVertex[] = [];
  const isInside = (vertex: ShadedVertex): boolean =>
    keepBelow ? vertex.y <= splitY + 1e-7 : vertex.y >= splitY - 1e-7;

  for (let index = 0; index < polygon.length; index += 1) {
    const current = polygon[index]!;
    const next = polygon[(index + 1) % polygon.length]!;
    const currentInside = isInside(current);
    const nextInside = isInside(next);
    if (currentInside) {
      clipped.push(current);
    }
    if (currentInside !== nextInside && Math.abs(next.y - current.y) > 1e-9) {
      const t = (splitY - current.y) / (next.y - current.y);
      clipped.push(lerpShadedVertex(current, next, t));
    }
  }

  if (clipped.length < 3) {
    return [];
  }

  const triangles: ShadedVertex[][] = [];
  const root = clipped[0]!;
  for (let index = 1; index + 1 < clipped.length; index += 1) {
    triangles.push([root, clipped[index]!, clipped[index + 1]!]);
  }
  return triangles;
}

function appendShadedTriangle(
  targetPositions: number[],
  targetNormals: number[],
  targetUvs: number[] | undefined,
  first: ShadedVertex,
  second: ShadedVertex,
  third: ShadedVertex,
  halfWidth: number,
  halfDepth: number,
  width: number,
  depth: number,
  includePlanarUv: boolean,
): void {
  for (const vertex of [first, second, third]) {
    targetPositions.push(vertex.x, vertex.y, vertex.z);
    targetNormals.push(vertex.nx, vertex.ny, vertex.nz);
    if (includePlanarUv && targetUvs !== undefined) {
      targetUvs.push((vertex.x + halfWidth) / width, (vertex.z + halfDepth) / depth);
    }
  }
}

function appendTriangle(
  targetPositions: number[],
  targetNormals: number[],
  targetUvs: number[] | undefined,
  sourcePositions: number[],
  sourceNormals: number[],
  triangleStart: number,
  halfWidth: number,
  halfDepth: number,
  width: number,
  depth: number,
  includePlanarUv: boolean,
): void {
  appendShadedTriangle(
    targetPositions,
    targetNormals,
    targetUvs,
    getShadedVertex(sourcePositions, sourceNormals, triangleStart),
    getShadedVertex(sourcePositions, sourceNormals, triangleStart + 3),
    getShadedVertex(sourcePositions, sourceNormals, triangleStart + 6),
    halfWidth,
    halfDepth,
    width,
    depth,
    includePlanarUv,
  );
}

function distributeSideTrianglesAtSplitY(
  first: ShadedVertex,
  second: ShadedVertex,
  third: ShadedVertex,
  splitY: number,
  lowerPositions: number[],
  lowerNormals: number[],
  upperPositions: number[],
  upperNormals: number[],
  halfWidth: number,
  halfDepth: number,
  width: number,
  depth: number,
): void {
  const lowerClips = clipTriangleAtSplitY(first, second, third, splitY, true);
  const upperClips = clipTriangleAtSplitY(first, second, third, splitY, false);
  for (const triangle of lowerClips) {
    appendShadedTriangle(
      lowerPositions,
      lowerNormals,
      undefined,
      triangle[0]!,
      triangle[1]!,
      triangle[2]!,
      halfWidth,
      halfDepth,
      width,
      depth,
      false,
    );
  }
  for (const triangle of upperClips) {
    appendShadedTriangle(
      upperPositions,
      upperNormals,
      undefined,
      triangle[0]!,
      triangle[1]!,
      triangle[2]!,
      halfWidth,
      halfDepth,
      width,
      depth,
      false,
    );
  }
}

function buildMeshFromSoup(
  device: GraphicsDevice,
  positions: number[],
  normals: number[],
  uvs: number[] | undefined,
): Mesh {
  const indices = Array.from({ length: positions.length / 3 }, (_entry, index) => index);
  const mesh = new Mesh(device);
  mesh.setPositions(positions, 3);
  mesh.setNormals(normals, 3);
  if (uvs !== undefined && uvs.length > 0) {
    mesh.setUvs(0, uvs, 2);
  }
  mesh.setIndices(indices);
  mesh.update();
  return mesh;
}

export const DISCARD_TILE_BEVEL_SEGMENT_COUNT = 2;

/** Bevel radius as a fraction of the smallest full box dimension. */
export const DISCARD_TILE_BEVEL_RADIUS_FRACTION = 0.18;

const TOP_FACE_NORMAL_Y_THRESHOLD = 0.72;

export function createBeveledDiscardTileMeshes(
  device: GraphicsDevice,
  width: number,
  height: number,
  depth: number,
  bevelRadiusFraction: number = DISCARD_TILE_BEVEL_RADIUS_FRACTION,
  segmentCount: number = DISCARD_TILE_BEVEL_SEGMENT_COUNT,
  caramelBandHeightFraction: number = DISCARD_TILE_SIDE_CARAMEL_BAND_HEIGHT_FRACTION,
): BeveledDiscardTileMeshes {
  const bevelRadius = Math.min(width, height, depth) * bevelRadiusFraction;
  const soup = buildBeveledBoxTriangleSoup(width, height, depth, bevelRadius, segmentCount);
  const splitY = height * caramelBandHeightFraction;
  const halfWidth = width * 0.5;
  const halfDepth = depth * 0.5;

  const lowerPositions: number[] = [];
  const lowerNormals: number[] = [];
  const upperPositions: number[] = [];
  const upperNormals: number[] = [];
  const topPositions: number[] = [];
  const topNormals: number[] = [];
  const topUvs: number[] = [];
  const bottomPositions: number[] = [];
  const bottomNormals: number[] = [];

  for (let triangleStart = 0; triangleStart < soup.positions.length; triangleStart += 9) {
    const first = getShadedVertex(soup.positions, soup.normals, triangleStart);
    const second = getShadedVertex(soup.positions, soup.normals, triangleStart + 3);
    const third = getShadedVertex(soup.positions, soup.normals, triangleStart + 6);
    const averageNormalY = (first.ny + second.ny + third.ny) / 3;

    if (averageNormalY >= TOP_FACE_NORMAL_Y_THRESHOLD) {
      appendShadedTriangle(
        topPositions,
        topNormals,
        topUvs,
        first,
        second,
        third,
        halfWidth,
        halfDepth,
        width,
        depth,
        true,
      );
      continue;
    }

    if (averageNormalY <= -TOP_FACE_NORMAL_Y_THRESHOLD) {
      appendShadedTriangle(
        bottomPositions,
        bottomNormals,
        undefined,
        first,
        second,
        third,
        halfWidth,
        halfDepth,
        width,
        depth,
        false,
      );
      continue;
    }

    distributeSideTrianglesAtSplitY(
      first,
      second,
      third,
      splitY,
      lowerPositions,
      lowerNormals,
      upperPositions,
      upperNormals,
      halfWidth,
      halfDepth,
      width,
      depth,
    );
  }

  return {
    lowerMesh: buildMeshFromSoup(device, lowerPositions, lowerNormals, undefined),
    upperMesh: buildMeshFromSoup(device, upperPositions, upperNormals, undefined),
    topFaceMesh: buildMeshFromSoup(device, topPositions, topNormals, topUvs),
    bottomMesh: buildMeshFromSoup(device, bottomPositions, bottomNormals, undefined),
  };
}
