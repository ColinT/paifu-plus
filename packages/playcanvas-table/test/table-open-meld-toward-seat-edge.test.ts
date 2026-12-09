import { describe, expect, it } from 'vitest';
import {
  getTableOpenMeldTowardSeatEdgeAlignment,
  TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS,
  TableOpenMeldTowardSeatEdgeReference,
} from '../src/table-open-meld-toward-seat-edge.js';

describe('table open meld toward-seat edge', () => {
  it('lists all face-up and rotated edge alignment combinations', () => {
    expect(TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS).toHaveLength(16);
    expect(TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS[0]!.displayNumber).toBe(1);
    expect(TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS[15]!.displayNumber).toBe(16);
  });

  it('defaults to preset 8: face-up back - half depth and rotated back - half width', () => {
    const alignment = getTableOpenMeldTowardSeatEdgeAlignment();
    expect(alignment.faceUp).toBe(TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfDepth);
    expect(alignment.calledInPlane).toBe(
      TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfWidth,
    );
  });
});
