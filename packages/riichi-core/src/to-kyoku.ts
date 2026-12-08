import { ExhaustiveDrawDeclarationStatus, KyokuTurnPhase, type Kyoku } from '@paifu/game-protocol';
import { ORIGINAL_SEATS_COMPASS_ORDER } from './seats/original-seat.js';
import type { KyokuState } from './kyoku-state.js';
import { toHandEnd } from './hand-end-summary.js';

function kyokuBase(kyoku: KyokuState): {
  round: number;
  honba: number;
  riichiSticks: number;
  dealerOriginalSeat: KyokuState['dealerOriginalSeat'];
  doraIndicators: readonly string[];
  wallRemaining: number;
} {
  return {
    round: kyoku.round,
    honba: kyoku.honba,
    riichiSticks: kyoku.riichiSticks,
    dealerOriginalSeat: kyoku.dealerOriginalSeat,
    doraIndicators: [...kyoku.doraIndicators],
    wallRemaining: kyoku.wall.length,
  };
}

/** Map authoritative kyoku state to the match-snapshot shape (phase-discriminated). */
export function toKyoku(kyoku: KyokuState): Kyoku {
  const base = kyokuBase(kyoku);
  switch (kyoku.phase) {
    case KyokuTurnPhase.Waiting:
      return { ...base, phase: KyokuTurnPhase.Waiting };
    case KyokuTurnPhase.Draw:
      if (kyoku.turnOriginalSeat === null) {
        throw new Error('kyoku invariant: turnOriginalSeat required in draw phase');
      }
      return { ...base, phase: KyokuTurnPhase.Draw, turnOriginalSeat: kyoku.turnOriginalSeat };
    case KyokuTurnPhase.Discard:
      if (kyoku.turnOriginalSeat === null) {
        throw new Error('kyoku invariant: turnOriginalSeat required in discard phase');
      }
      return { ...base, phase: KyokuTurnPhase.Discard, turnOriginalSeat: kyoku.turnOriginalSeat };
    case KyokuTurnPhase.ExhaustiveDraw: {
      if (kyoku.turnOriginalSeat === null || kyoku.exhaustiveDraw === null) {
        throw new Error('kyoku invariant: exhaustive draw phase requires turn and progress');
      }
      const declarationStatuses = ORIGINAL_SEATS_COMPASS_ORDER.map((originalSeat) => {
        const declared = kyoku.exhaustiveDraw!.declarations[originalSeat];
        if (declared === null) return ExhaustiveDrawDeclarationStatus.Pending;
        return declared
          ? ExhaustiveDrawDeclarationStatus.Tenpai
          : ExhaustiveDrawDeclarationStatus.Noten;
      }) as [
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
      if (kyoku.lastDiscard === null) {
        throw new Error('kyoku invariant: lastDiscard required in claim_window phase');
      }
      return {
        ...base,
        phase: KyokuTurnPhase.ClaimWindow,
        lastDiscard: {
          tile: kyoku.lastDiscard.tile,
          seat: kyoku.lastDiscard.seat,
        },
      };
    case KyokuTurnPhase.Ended:
      if (kyoku.handEnd === null) {
        throw new Error('kyoku invariant: handEnd required in ended phase');
      }
      return {
        ...base,
        phase: KyokuTurnPhase.Ended,
        handEnd: toHandEnd(kyoku.handEnd),
      };
    default: {
      const _exhaustive: never = kyoku.phase;
      throw new Error(`kyoku invariant: unknown phase ${String(_exhaustive)}`);
    }
  }
}
