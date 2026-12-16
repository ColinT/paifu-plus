import { describe, expect, it } from 'vitest';
import {
  getOpponentTedashiGapPhase,
  OpponentTedashiGapPhase,
  type OpponentTedashiGapAnimation,
} from '../src/opponent-seat-hand/opponent-seat-hand-layout.js';

const sampleGap: OpponentTedashiGapAnimation = {
  gapSlotIndex: 1,
  displaySlotCount: 13,
  finalSlotCount: 12,
  normalHandSize: 13,
  openMeldTileCount: 0,
  isTsumoLayout: true,
  gapStartedAtSeconds: 1,
};

describe('getOpponentTedashiGapPhase', () => {
  it('returns Hold before hold duration elapses', () => {
    expect(getOpponentTedashiGapPhase(sampleGap, 1.1)).toBe(OpponentTedashiGapPhase.Hold);
  });

  it('returns Collapse during collapse window', () => {
    expect(getOpponentTedashiGapPhase(sampleGap, 1.5)).toBe(OpponentTedashiGapPhase.Collapse);
  });

  it('returns undefined after full hold and collapse', () => {
    expect(getOpponentTedashiGapPhase(sampleGap, 2)).toBeUndefined();
  });
});
