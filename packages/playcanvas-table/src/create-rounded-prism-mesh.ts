import { calculateNormals, type GraphicsDevice, Mesh } from 'playcanvas';
import { DISCARD_TILE_SIDE_CARAMEL_BAND_HEIGHT_FRACTION } from './tile-dimensions.js';

type ProfilePoint = {
  readonly x: number;
  readonly z: number;
};

/** Closed rounded-rectangle loop in the XZ plane, centered on the origin. */
function sampleRoundedRectangleProfile(
  halfWidth: number,
  halfDepth: number,
  cornerRadius: number,
  segmentsPerCorner: number,
): ProfilePoint[] {
  const points: ProfilePoint[] = [];
  const radius = Math.min(cornerRadius, halfWidth, halfDepth);
  const innerHalfWidth = halfWidth - radius;
  const innerHalfDepth = halfDepth - radius;

  const pushArc = (
    centerX: number,
    centerZ: number,
    startAngleRadians: number,
    endAngleRadians: number,
  ): void => {
    const segmentCount = Math.max(1, segmentsPerCorner);
    for (let segment = 0; segment <= segmentCount; segment += 1) {
      const t = segment / segmentCount;
      const angle = startAngleRadians + (endAngleRadians - startAngleRadians) * t;
      points.push({
        x: centerX + Math.cos(angle) * radius,
        z: centerZ + Math.sin(angle) * radius,
      });
    }
  };

  pushArc(innerHalfWidth, innerHalfDepth, -Math.PI / 2, 0);
  pushArc(innerHalfWidth, -innerHalfDepth, 0, Math.PI / 2);
  pushArc(-innerHalfWidth, -innerHalfDepth, Math.PI / 2, Math.PI);
  pushArc(-innerHalfWidth, innerHalfDepth, Math.PI, (3 * Math.PI) / 2);

  if (points.length > 1) {
    const first = points[0]!;
    const last = points[points.length - 1]!;
    if (Math.hypot(first.x - last.x, first.z - last.z) < 1e-5) {
      points.pop();
    }
  }

  // CCW outer loop in XZ when viewed from +Y (walls and caps face outward).
  points.reverse();

  return points;
}

/**
 * Vertical prism with a rounded-rectangle footprint (Y = thickness, footprint in XZ).
 * Pivot at the bottom center (y = 0).
 */
export function createRoundedPrismMesh(
  device: GraphicsDevice,
  width: number,
  depth: number,
  height: number,
  cornerRadiusFraction: number,
  segmentsPerCorner: number,
): Mesh {
  const halfWidth = width * 0.5;
  const halfDepth = depth * 0.5;
  const cornerRadius = Math.min(halfWidth, halfDepth) * cornerRadiusFraction;
  const profile = sampleRoundedRectangleProfile(
    halfWidth,
    halfDepth,
    cornerRadius,
    segmentsPerCorner,
  );
  const pointCount = profile.length;

  const positions: number[] = [];
  const uvs: number[] = [];

  for (const point of profile) {
    positions.push(point.x, 0, point.z);
    uvs.push((point.x + halfWidth) / width, (point.z + halfDepth) / depth);
  }
  for (const point of profile) {
    positions.push(point.x, height, point.z);
    uvs.push((point.x + halfWidth) / width, (point.z + halfDepth) / depth);
  }

  const indices: number[] = [];

  for (let index = 0; index < pointCount; index += 1) {
    const next = (index + 1) % pointCount;
    const bottomStart = index;
    const bottomEnd = next;
    const topStart = pointCount + index;
    const topEnd = pointCount + next;
    indices.push(bottomStart, topStart, topEnd);
    indices.push(bottomStart, topEnd, bottomEnd);
  }

  if (pointCount >= 3) {
    for (let index = 1; index < pointCount - 1; index += 1) {
      indices.push(pointCount, pointCount + index + 1, pointCount + index);
    }
    for (let index = 1; index < pointCount - 1; index += 1) {
      indices.push(0, index, index + 1);
    }
  }

  const mesh = new Mesh(device);
  mesh.setPositions(positions, 3);
  mesh.setNormals(calculateNormals(positions, indices));
  mesh.setUvs(0, uvs, 2);
  mesh.setIndices(indices);
  mesh.update();
  return mesh;
}

/** Bottom band height as a fraction of tile thickness (caramel); upper band is cream (8:2). */
export const ROUNDED_TILE_SIDE_CARAMEL_HEIGHT_FRACTION =
  DISCARD_TILE_SIDE_CARAMEL_BAND_HEIGHT_FRACTION;

export type RoundedPrismBandedWallMeshes = {
  readonly lowerMesh: Mesh;
  readonly upperMesh: Mesh;
  readonly topFaceMesh: Mesh;
};

/**
 * Rounded footprint prism split into caramel lower walls and cream upper walls + rounded top.
 * Pivot at bottom center (y = 0).
 */
export function createRoundedPrismBandedWallMeshes(
  device: GraphicsDevice,
  width: number,
  depth: number,
  height: number,
  cornerRadiusFraction: number,
  segmentsPerCorner: number,
  bottomBandHeightFraction: number = ROUNDED_TILE_SIDE_CARAMEL_HEIGHT_FRACTION,
): RoundedPrismBandedWallMeshes {
  const halfWidth = width * 0.5;
  const halfDepth = depth * 0.5;
  const cornerRadius = Math.min(halfWidth, halfDepth) * cornerRadiusFraction;
  const profile = sampleRoundedRectangleProfile(
    halfWidth,
    halfDepth,
    cornerRadius,
    segmentsPerCorner,
  );
  const pointCount = profile.length;
  const splitY = height * bottomBandHeightFraction;

  const pushProfileRing = (y: number, uvs: number[], positions: number[]): void => {
    for (const point of profile) {
      positions.push(point.x, y, point.z);
      uvs.push((point.x + halfWidth) / width, (point.z + halfDepth) / depth);
    }
  };

  const buildPlanarUvRoundedTopCapMesh = (y: number, facePositiveY: boolean): Mesh => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const mapPlanarUv = (x: number, z: number): { readonly u: number; readonly v: number } => ({
      u: (x + halfWidth) / width,
      v: (z + halfDepth) / depth,
    });

    for (const point of profile) {
      const textureUv = mapPlanarUv(point.x, point.z);
      positions.push(point.x, y, point.z);
      uvs.push(textureUv.u, textureUv.v);
    }

    const centerIndex = pointCount;
    positions.push(0, y, 0);
    uvs.push(0.5, 0.5);

    for (let index = 0; index < pointCount; index += 1) {
      const next = (index + 1) % pointCount;
      if (facePositiveY) {
        indices.push(centerIndex, index, next);
      } else {
        indices.push(centerIndex, next, index);
      }
    }

    const mesh = new Mesh(device);
    mesh.setPositions(positions, 3);
    mesh.setNormals(calculateNormals(positions, indices));
    mesh.setUvs(0, uvs, 2);
    mesh.setIndices(indices);
    mesh.update();
    return mesh;
  };

  const buildWallMesh = (
    bottomY: number,
    topY: number,
    includeBottomCap: boolean,
    includeTopCap: boolean,
  ): Mesh => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    pushProfileRing(bottomY, uvs, positions);
    const bottomRingStart = 0;
    pushProfileRing(topY, uvs, positions);
    const topRingStart = pointCount;

    for (let index = 0; index < pointCount; index += 1) {
      const next = (index + 1) % pointCount;
      const bottomStart = bottomRingStart + index;
      const bottomEnd = bottomRingStart + next;
      const topStart = topRingStart + index;
      const topEnd = topRingStart + next;
      indices.push(bottomStart, topStart, topEnd);
      indices.push(bottomStart, topEnd, bottomEnd);
    }

    if (includeBottomCap && pointCount >= 3) {
      for (let index = 1; index < pointCount - 1; index += 1) {
        indices.push(bottomRingStart, bottomRingStart + index + 1, bottomRingStart + index);
      }
    }

    if (includeTopCap && pointCount >= 3) {
      for (let index = 1; index < pointCount - 1; index += 1) {
        indices.push(topRingStart, topRingStart + index, topRingStart + index + 1);
      }
    }

    const mesh = new Mesh(device);
    mesh.setPositions(positions, 3);
    mesh.setNormals(calculateNormals(positions, indices));
    mesh.setUvs(0, uvs, 2);
    mesh.setIndices(indices);
    mesh.update();
    return mesh;
  };

  return {
    lowerMesh: buildWallMesh(0, splitY, false, false),
    upperMesh: buildWallMesh(splitY, height, false, false),
    topFaceMesh: buildPlanarUvRoundedTopCapMesh(height, true),
  };
}
