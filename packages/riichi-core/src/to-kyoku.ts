import { ExhaustiveDrawDeclarationStatus, KyokuTurnPhase, type Kyoku } from '@paifu/game-protocol';
import type { KyokuState } from './kyoku-state.js';
import { toHandEnd } from './hand-end-summary.js';
import { tileToWire, wireTiles } from './wire-tile.js';

function kyokuBase(kyoku: KyokuState): {
  round: number;
  honba: number;
  riichiSticks: number;
  dealerSeat: number;
  doraIndicators: readonly number[];
  wallRemaining: number;
} {
  const catalog = kyoku.tileCatalog;
  return {
    round: kyoku.round,
    honba: kyoku.honba,
    riichiSticks: kyoku.riichiSticks,
    dealerSeat: kyoku.dealerSeat,
    doraIndicators: wireTiles(catalog, kyoku.doraIndicators),
    wallRemaining: kyoku.wall.length,
  };
}

/** Map authoritative kyoku state to the match-snapshot shape (phase-discriminated). */
export function toKyoku(kyoku: KyokuState): Kyoku {
  const catalog = kyoku.tileCatalog;
  const base = kyokuBase(kyoku);
  switch (kyoku.phase) {
    case KyokuTurnPhase.Waiting:
      return { ...base, phase: KyokuTurnPhase.Waiting };
    case KyokuTurnPhase.Draw:
      if (kyoku.turnSeat === null) {
        throw new Error('kyoku invariant: turnSeat required in draw phase');
      }
      return { ...base, phase: KyokuTurnPhase.Draw, turnSeat: kyoku.turnSeat };
    case KyokuTurnPhase.Discard:
      if (kyoku.turnSeat === null) {
        throw new Error('kyoku invariant: turnSeat required in discard phase');
      }
      return { ...base, phase: KyokuTurnPhase.Discard, turnSeat: kyoku.turnSeat };
    case KyokuTurnPhase.ExhaustiveDraw: {
      if (kyoku.turnSeat === null || kyoku.exhaustiveDraw === null) {
        throw new Error('kyoku invariant: exhaustive draw phase requires turnSeat and progress');
      }
      const declarationStatuses = kyoku.exhaustiveDraw.declarations.map((declared) => {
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
        declarationSeat: kyoku.turnSeat,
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
          tile: tileToWire(catalog, kyoku.lastDiscard.tile),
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
        handEnd: toHandEnd(catalog, kyoku.handEnd),
      };
    default: {
      const _exhaustive: never = kyoku.phase;
      throw new Error(`kyoku invariant: unknown phase ${String(_exhaustive)}`);
    }
  }
}
