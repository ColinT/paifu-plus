import { describe, expect, it } from 'vitest';
import {
  TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS,
  TableOpenMeldTowardSeatEdgeReference,
} from '../src/table-open-meld-toward-seat-edge.js';

describe('table open meld toward-seat edge', () => {
  it('lists all face-up and rotated edge alignment combinations', () => {
    expect(TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS).toHaveLength(16);
    const presetIds = new Set(
      TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS.map((preset) => preset.presetId),
    );
    expect(presetIds.size).toBe(16);
    for (const faceUp of Object.values(TableOpenMeldTowardSeatEdgeReference)) {
      for (const calledInPlane of Object.values(TableOpenMeldTowardSeatEdgeReference)) {
        const match = TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS.find(
          (preset) => preset.faceUp === faceUp && preset.calledInPlane === calledInPlane,
        );
        expect(match).toBeDefined();
      }
    }
  });
});
