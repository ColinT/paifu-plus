import { describe, expect, it } from 'vitest';
import {
  OPEN_MELD_TOWARD_SEAT_EDGE_ALIGNMENT,
  TableOpenMeldTowardSeatEdgeReference,
} from '../src/table-open-meld-toward-seat-edge.js';

describe('table open meld toward-seat edge', () => {
  it('uses face-up back + half depth and rotated back - half width', () => {
    expect(OPEN_MELD_TOWARD_SEAT_EDGE_ALIGNMENT.faceUp).toBe(
      TableOpenMeldTowardSeatEdgeReference.BackEdgePlusHalfDepth,
    );
    expect(OPEN_MELD_TOWARD_SEAT_EDGE_ALIGNMENT.calledInPlane).toBe(
      TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfWidth,
    );
  });
});
