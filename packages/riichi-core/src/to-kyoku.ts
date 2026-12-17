import {
  ExhaustiveDrawDeclarationStatus,
  KyokuTurnPhase,
  type ConcealedTileWire,
  type Kyoku,
  type WallRemainingSlotWire,
} from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import { getKyokuDeadWallTilesForViewer } from './get-kyoku-dead-wall-tiles.js';
import { ORIGINAL_SEATS_COMPASS_ORDER, type OriginalSeat } from './seats/original-seat.js';
import type { KyokuState } from './kyoku-state.js';
import { toHandEnd } from './hand-end-summary.js';
import type { DiceRoll } from './dice-roll.js';
import type { WallBreak } from './wall-break.js';
import { getKyokuDoraIndicatorPerimeterStackIndices } from './get-kyoku-dora-indicator-perimeter-stack-indices.js';
import { getKyokuRemainingWallSlotsForViewer } from './get-kyoku-remaining-wall-slots.js';
import { getWallLiveTileIds } from './wall.js';

function kyokuBase(
  kyoku: KyokuState,
  viewerOriginalSeat: OriginalSeat | null,
): {
  round: number;
  honba: number;
  riichiSticks: number;
  dealerOriginalSeat: KyokuState['dealerOriginalSeat'];
  diceRoll: DiceRoll;
  wallBreak: WallBreak;
  doraIndicatorTileIds: readonly TileId[];
  doraIndicatorPerimeterStackIndices: readonly number[];
  deadWallTiles: readonly ConcealedTileWire[];
  wallRemaining: number;
  remainingWallSlots: readonly WallRemainingSlotWire[];
} {
  const deadWallTileCount = kyoku.deadWallTileIds.length;
  return {
    round: kyoku.round,
    honba: kyoku.honba,
    riichiSticks: kyoku.riichiSticks,
    dealerOriginalSeat: kyoku.dealerOriginalSeat,
    diceRoll: kyoku.diceRoll,
    wallBreak: kyoku.wall.wallBreak,
    doraIndicatorTileIds: [...kyoku.doraIndicatorTileIds],
    doraIndicatorPerimeterStackIndices: getKyokuDoraIndicatorPerimeterStackIndices(
      kyoku.wall,
      kyoku.doraIndicatorTileIds,
    ),
    deadWallTiles: getKyokuDeadWallTilesForViewer(
      kyoku.wall,
      deadWallTileCount,
      viewerOriginalSeat,
    ),
    wallRemaining: getWallLiveTileIds(kyoku.wall, deadWallTileCount).length,
    remainingWallSlots: getKyokuRemainingWallSlotsForViewer(kyoku.wall),
  };
}

/** Map authoritative kyoku state to the per-viewer match-snapshot shape (phase-discriminated). */
export function toKyoku(kyoku: KyokuState, viewerOriginalSeat: OriginalSeat | null): Kyoku {
  const base = kyokuBase(kyoku, viewerOriginalSeat);
  switch (kyoku.phase) {
    case KyokuTurnPhase.Waiting:
      return { ...base, phase: KyokuTurnPhase.Waiting };
    case KyokuTurnPhase.Draw:
      return {
        ...base,
        phase: KyokuTurnPhase.Draw,
        turnOriginalSeat: kyoku.turnOriginalSeat,
        latestDiscardOrCall: kyoku.latestDiscardOrCall,
      };
    case KyokuTurnPhase.Discard:
      return {
        ...base,
        phase: KyokuTurnPhase.Discard,
        turnOriginalSeat: kyoku.turnOriginalSeat,
        latestDiscardOrCall: kyoku.latestDiscardOrCall,
      };
    case KyokuTurnPhase.ExhaustiveDraw: {
      const declarationStatuses = ORIGINAL_SEATS_COMPASS_ORDER.map(
        (originalSeat) => kyoku.exhaustiveDraw.declarations[originalSeat],
      ) as [
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
      ];
      return {
        ...base,
        phase: KyokuTurnPhase.ExhaustiveDraw,
        declarationOriginalSeat: kyoku.turnOriginalSeat,
        declarationStatuses,
      };
    }
    case KyokuTurnPhase.ClaimWindow:
      return {
        ...base,
        phase: KyokuTurnPhase.ClaimWindow,
        lastDiscard: {
          tileId: kyoku.lastDiscard.tileId,
          seat: kyoku.lastDiscard.seat,
        },
      };
    case KyokuTurnPhase.Ended:
      return {
        ...base,
        phase: KyokuTurnPhase.Ended,
        handEnd: toHandEnd(kyoku.handEnd),
      };
    default: {
      const _exhaustive: never = kyoku;
      throw new Error(`kyoku invariant: unknown phase ${String(_exhaustive)}`);
    }
  }
}
