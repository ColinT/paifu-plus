import { BoxGeometry, Mesh, Vec3, type GraphicsDevice } from 'playcanvas';
import { DISCARD_TILE_SIDE_CARAMEL_BAND_HEIGHT_FRACTION } from './tile-dimensions.js';
import type { RoundedPrismBandedWallMeshes } from './create-rounded-prism-mesh.js';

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
  for (let vertex = 0; vertex < 3; vertex += 1) {
    const offset = triangleStart + vertex * 3;
    const x = sourcePositions[offset]!;
    const y = sourcePositions[offset + 1]!;
    const z = sourcePositions[offset + 2]!;
    targetPositions.push(x, y, z);
    targetNormals.push(
      sourceNormals[offset]!,
      sourceNormals[offset + 1]!,
      sourceNormals[offset + 2]!,
    );
    if (includePlanarUv && targetUvs !== undefined) {
      targetUvs.push((x + halfWidth) / width, (z + halfDepth) / depth);
    }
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
): RoundedPrismBandedWallMeshes {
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

  for (let triangleStart = 0; triangleStart < soup.positions.length; triangleStart += 9) {
    const centroidY =
      (soup.positions[triangleStart + 1]! +
        soup.positions[triangleStart + 4]! +
        soup.positions[triangleStart + 7]!) /
      3;
    const averageNormalY =
      (soup.normals[triangleStart + 1]! +
        soup.normals[triangleStart + 4]! +
        soup.normals[triangleStart + 7]!) /
      3;

    if (averageNormalY >= TOP_FACE_NORMAL_Y_THRESHOLD) {
      appendTriangle(
        topPositions,
        topNormals,
        topUvs,
        soup.positions,
        soup.normals,
        triangleStart,
        halfWidth,
        halfDepth,
        width,
        depth,
        true,
      );
      continue;
    }

    if (centroidY <= splitY) {
      appendTriangle(
        lowerPositions,
        lowerNormals,
        undefined,
        soup.positions,
        soup.normals,
        triangleStart,
        halfWidth,
        halfDepth,
        width,
        depth,
        false,
      );
    } else {
      appendTriangle(
        upperPositions,
        upperNormals,
        undefined,
        soup.positions,
        soup.normals,
        triangleStart,
        halfWidth,
        halfDepth,
        width,
        depth,
        false,
      );
    }
  }

  return {
    lowerMesh: buildMeshFromSoup(device, lowerPositions, lowerNormals, undefined),
    upperMesh: buildMeshFromSoup(device, upperPositions, upperNormals, undefined),
    topFaceMesh: buildMeshFromSoup(device, topPositions, topNormals, topUvs),
  };
}
