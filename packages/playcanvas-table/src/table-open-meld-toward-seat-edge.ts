import { DISCARD_TILE_WORLD_DEPTH, DISCARD_TILE_WORLD_WIDTH } from './discard-pond-placement.js';

/** Which tile edge sits on the shared toward-seat back-edge line (center = backEdge + offset). */
export enum TableOpenMeldTowardSeatEdgeReference {
  BackEdgePlusHalfDepth = 'back_edge_plus_half_depth',
  BackEdgeMinusHalfDepth = 'back_edge_minus_half_depth',
  BackEdgePlusHalfWidth = 'back_edge_plus_half_width',
  BackEdgeMinusHalfWidth = 'back_edge_minus_half_width',
}

export type TableOpenMeldTowardSeatEdgeAlignment = {
  readonly faceUp: TableOpenMeldTowardSeatEdgeReference;
  readonly calledInPlane: TableOpenMeldTowardSeatEdgeReference;
};

/** Face-up: back + ½ depth · rotated (called): back − ½ width. */
export const OPEN_MELD_TOWARD_SEAT_EDGE_ALIGNMENT: TableOpenMeldTowardSeatEdgeAlignment = {
  faceUp: TableOpenMeldTowardSeatEdgeReference.BackEdgePlusHalfDepth,
  calledInPlane: TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfWidth,
};

export function getOpenMeldTileCenterAlongTowardSeatFromBackEdge(
  rowTowardSeatBackEdge: number,
  edgeReference: TableOpenMeldTowardSeatEdgeReference,
): number {
  switch (edgeReference) {
    case TableOpenMeldTowardSeatEdgeReference.BackEdgePlusHalfDepth:
      return rowTowardSeatBackEdge + DISCARD_TILE_WORLD_DEPTH * 0.5;
    case TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfDepth:
      return rowTowardSeatBackEdge - DISCARD_TILE_WORLD_DEPTH * 0.5;
    case TableOpenMeldTowardSeatEdgeReference.BackEdgePlusHalfWidth:
      return rowTowardSeatBackEdge + DISCARD_TILE_WORLD_WIDTH * 0.5;
    case TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfWidth:
      return rowTowardSeatBackEdge - DISCARD_TILE_WORLD_WIDTH * 0.5;
    default: {
      const _exhaustive: never = edgeReference;
      return _exhaustive;
    }
  }
}
