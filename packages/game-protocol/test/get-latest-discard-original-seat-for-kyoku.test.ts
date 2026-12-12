import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { getLatestDiscardOriginalSeatForKyoku, type Kyoku } from '../src/index.js';
import { KyokuTurnPhase } from '../src/kyoku-turn-phase.js';
import { OriginalSeat } from '../src/original-seat.js';
import { ExhaustiveDrawDeclarationStatus } from '../src/exhaustive-draw-declaration-status.js';

function createKyokuBase() {
  return {
    round: 0,
    honba: 0,
    riichiSticks: 0,
    dealerOriginalSeat: OriginalSeat.East,
    diceRoll: { values: [3, 4], total: 7 },
    wallBreak: { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 },
    doraIndicators: [] as TileId[],
    wallRemaining: 70,
  };
}

describe('getLatestDiscardOriginalSeatForKyoku', () => {
  it('returns null while waiting for the hand to deal', () => {
    const kyoku: Kyoku = { ...createKyokuBase(), phase: KyokuTurnPhase.Waiting };
    expect(getLatestDiscardOriginalSeatForKyoku(kyoku)).toBeNull();
  });

  it('returns the seat before turnOriginalSeat during Draw', () => {
    const kyoku: Kyoku = {
      ...createKyokuBase(),
      phase: KyokuTurnPhase.Draw,
      turnOriginalSeat: OriginalSeat.South,
    };
    expect(getLatestDiscardOriginalSeatForKyoku(kyoku)).toBe(OriginalSeat.East);
  });

  it('returns the seat before turnOriginalSeat during Discard, wrapping from East to North', () => {
    const kyoku: Kyoku = {
      ...createKyokuBase(),
      phase: KyokuTurnPhase.Discard,
      turnOriginalSeat: OriginalSeat.East,
    };
    expect(getLatestDiscardOriginalSeatForKyoku(kyoku)).toBe(OriginalSeat.North);
  });

  it('returns the exact discarder during ClaimWindow', () => {
    const kyoku: Kyoku = {
      ...createKyokuBase(),
      phase: KyokuTurnPhase.ClaimWindow,
      lastDiscard: { tileId: TileId.Man1, seat: OriginalSeat.West },
    };
    expect(getLatestDiscardOriginalSeatForKyoku(kyoku)).toBe(OriginalSeat.West);
  });

  it('returns null during ExhaustiveDraw', () => {
    const kyoku: Kyoku = {
      ...createKyokuBase(),
      phase: KyokuTurnPhase.ExhaustiveDraw,
      declarationOriginalSeat: OriginalSeat.East,
      declarationStatuses: [
        ExhaustiveDrawDeclarationStatus.Pending,
        ExhaustiveDrawDeclarationStatus.Pending,
        ExhaustiveDrawDeclarationStatus.Pending,
        ExhaustiveDrawDeclarationStatus.Pending,
      ],
    };
    expect(getLatestDiscardOriginalSeatForKyoku(kyoku)).toBeNull();
  });
});
