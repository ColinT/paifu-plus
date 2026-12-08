import { calculateNormals, type GraphicsDevice, Mesh } from 'playcanvas';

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

  let centerX = 0;
  let centerZ = 0;
  for (const point of profile) {
    centerX += point.x;
    centerZ += point.z;
  }
  centerX /= pointCount;
  centerZ /= pointCount;

  for (const point of profile) {
    positions.push(point.x, 0, point.z);
    uvs.push((point.x + halfWidth) / width, (point.z + halfDepth) / depth);
  }
  for (const point of profile) {
    positions.push(point.x, height, point.z);
    uvs.push((point.x + halfWidth) / width, (point.z + halfDepth) / depth);
  }

  const bottomCenterVertex = positions.length / 3;
  positions.push(centerX, 0, centerZ);
  uvs.push(0.5, 0.5);

  const topCenterVertex = positions.length / 3;
  positions.push(centerX, height, centerZ);
  uvs.push(0.5, 0.5);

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

  for (let index = 0; index < pointCount; index += 1) {
    const next = (index + 1) % pointCount;
    indices.push(topCenterVertex, pointCount + next, pointCount + index);
  }

  for (let index = 0; index < pointCount; index += 1) {
    const next = (index + 1) % pointCount;
    indices.push(bottomCenterVertex, index, next);
  }

  const mesh = new Mesh(device);
  mesh.setPositions(positions, 3);
  mesh.setNormals(calculateNormals(positions, indices));
  mesh.setUvs(0, uvs, 2);
  mesh.setIndices(indices);
  mesh.update();
  return mesh;
}
