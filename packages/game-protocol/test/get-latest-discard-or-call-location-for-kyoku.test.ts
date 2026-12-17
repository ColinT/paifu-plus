import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { getLatestDiscardOrCallLocationForKyoku, type Kyoku } from '../src/index.js';
import { KyokuTurnPhase } from '../src/kyoku-turn-phase.js';
import { OriginalSeat } from '../src/original-seat.js';
import { ExhaustiveDrawDeclarationStatus } from '../src/exhaustive-draw-declaration-status.js';
import { LatestDiscardOrCallLocationKind } from '../src/parse-kyoku.js';

function createKyokuBase() {
  return {
    round: 0,
    honba: 0,
    riichiSticks: 0,
    dealerOriginalSeat: OriginalSeat.East,
    diceRoll: { values: [3, 4], total: 7 },
    wallBreak: { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 },
    doraIndicatorTileIds: [] as TileId[],
    doraIndicatorPerimeterStackIndices: [] as number[],
    remainingWallSlots: [],
    deadWallTiles: [],
    wallRemaining: 70,
  };
}

describe('getLatestDiscardOrCallLocationForKyoku', () => {
  it('returns null while waiting for the hand to deal', () => {
    const kyoku: Kyoku = { ...createKyokuBase(), phase: KyokuTurnPhase.Waiting };
    expect(getLatestDiscardOrCallLocationForKyoku(kyoku)).toBeNull();
  });

  it('returns null during Draw before the first discard of the hand', () => {
    const kyoku: Kyoku = {
      ...createKyokuBase(),
      phase: KyokuTurnPhase.Draw,
      turnOriginalSeat: OriginalSeat.South,
      latestDiscardOrCall: null,
    };
    expect(getLatestDiscardOrCallLocationForKyoku(kyoku)).toBeNull();
  });

  it('reads latestDiscardOrCall directly during Draw/Discard instead of guessing from turnOriginalSeat', () => {
    // East discarded, West called pon on it: turnOriginalSeat is now West (not East's clockwise
    // neighbor), so the tile's location has to be carried on kyoku rather than derived.
    const kyoku: Kyoku = {
      ...createKyokuBase(),
      phase: KyokuTurnPhase.Discard,
      turnOriginalSeat: OriginalSeat.West,
      latestDiscardOrCall: {
        kind: LatestDiscardOrCallLocationKind.Meld,
        seat: OriginalSeat.West,
        isKan: false,
      },
    };
    expect(getLatestDiscardOrCallLocationForKyoku(kyoku)).toEqual({
      kind: LatestDiscardOrCallLocationKind.Meld,
      seat: OriginalSeat.West,
      isKan: false,
    });
  });

  it('returns the exact discarder during ClaimWindow', () => {
    const kyoku: Kyoku = {
      ...createKyokuBase(),
      phase: KyokuTurnPhase.ClaimWindow,
      lastDiscard: { tileId: TileId.Man1, seat: OriginalSeat.West },
    };
    expect(getLatestDiscardOrCallLocationForKyoku(kyoku)).toEqual({
      kind: LatestDiscardOrCallLocationKind.Pond,
      seat: OriginalSeat.West,
    });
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
    expect(getLatestDiscardOrCallLocationForKyoku(kyoku)).toBeNull();
  });
});
