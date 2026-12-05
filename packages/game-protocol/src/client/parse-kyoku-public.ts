import { ExhaustiveDrawDeclarationStatus } from '../exhaustive-draw-declaration-status.js';
import { KyokuTurnPhase } from '../kyoku-turn-phase.js';
import type { HandEndPublic } from '../parse-hand-end-public.js';
import { parseHandEndPublic } from '../parse-hand-end-public.js';
import {
  parseNumberArrayOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';

export type KyokuLastDiscard = {
  readonly tile: number;
  readonly seat: number;
};

type KyokuPublicBase = {
  readonly round: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly dealerSeat: number;
  readonly doraIndicators: readonly number[];
  readonly wallRemaining: number;
};

export type KyokuPublic =
  | (KyokuPublicBase & { readonly phase: KyokuTurnPhase.Waiting })
  | (KyokuPublicBase & { readonly phase: KyokuTurnPhase.Draw; readonly turnSeat: number })
  | (KyokuPublicBase & { readonly phase: KyokuTurnPhase.Discard; readonly turnSeat: number })
  | (KyokuPublicBase & {
      readonly phase: KyokuTurnPhase.ClaimWindow;
      readonly lastDiscard: KyokuLastDiscard;
    })
  | (KyokuPublicBase & {
      readonly phase: KyokuTurnPhase.ExhaustiveDraw;
      readonly declarationSeat: number;
      readonly declarationStatuses: readonly [
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
      ];
    })
  | (KyokuPublicBase & {
      readonly phase: KyokuTurnPhase.Ended;
      readonly handEnd: HandEndPublic;
    });

function parseKyokuPublicBase(record: Record<string, unknown>): KyokuPublicBase {
  return {
    round: parseNumberOrThrow(record['round'], 'kyoku.round must be a number'),
    honba: parseNumberOrThrow(record['honba'], 'kyoku.honba must be a number'),
    riichiSticks: parseNumberOrThrow(record['riichiSticks'], 'kyoku.riichiSticks must be a number'),
    dealerSeat: parseNumberOrThrow(record['dealerSeat'], 'kyoku.dealerSeat must be a number'),
    doraIndicators: parseNumberArrayOrThrow(record['doraIndicators'], 'kyoku.doraIndicators'),
    wallRemaining: parseNumberOrThrow(
      record['wallRemaining'],
      'kyoku.wallRemaining must be a number',
    ),
  };
}

function parseKyokuLastDiscard(raw: unknown): KyokuLastDiscard {
  const discardRecord = parseRecordOrThrow(raw, 'kyoku.lastDiscard must be an object');
  return {
    tile: parseNumberOrThrow(discardRecord['tile'], 'lastDiscard.tile must be a number'),
    seat: parseNumberOrThrow(discardRecord['seat'], 'lastDiscard.seat must be a number'),
  };
}

function requireTurnSeat(record: Record<string, unknown>, phase: string): number {
  const turnSeat = record['turnSeat'];
  if (turnSeat === undefined || turnSeat === null) {
    throw new Error(`kyoku.turnSeat is required when phase is "${phase}"`);
  }
  return parseNumberOrThrow(turnSeat, 'kyoku.turnSeat must be a number');
}

function rejectFieldIfPresent(record: Record<string, unknown>, field: string, phase: string): void {
  if (record[field] !== undefined && record[field] !== null) {
    throw new Error(`kyoku.${field} must not be set when phase is "${phase}"`);
  }
}

export function parseKyokuPublic(raw: unknown): KyokuPublic {
  const record = parseRecordOrThrow(raw, 'snapshot.kyoku must be an object');
  const base = parseKyokuPublicBase(record);
  const phase = parseStringFromEnumOrThrow(
    record['phase'],
    KyokuTurnPhase,
    `kyoku.phase must be one of: ${stringEnumAllowedList(KyokuTurnPhase)}`,
  );

  switch (phase) {
    case KyokuTurnPhase.Waiting:
      rejectFieldIfPresent(record, 'turnSeat', phase);
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'declarationSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      return { ...base, phase };
    case KyokuTurnPhase.Draw:
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'declarationSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      return { ...base, phase, turnSeat: requireTurnSeat(record, phase) };
    case KyokuTurnPhase.Discard:
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'declarationSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      return { ...base, phase, turnSeat: requireTurnSeat(record, phase) };
    case KyokuTurnPhase.ExhaustiveDraw: {
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'turnSeat', phase);
      const declarationSeat = parseNumberOrThrow(
        record['declarationSeat'],
        'kyoku.declarationSeat must be a number',
      );
      const statusesRaw = record['declarationStatuses'];
      if (!Array.isArray(statusesRaw) || statusesRaw.length !== 4) {
        throw new Error('kyoku.declarationStatuses must be an array of length 4');
      }
      const declarationStatuses = statusesRaw.map((status, index) =>
        parseStringFromEnumOrThrow(
          status,
          ExhaustiveDrawDeclarationStatus,
          `kyoku.declarationStatuses[${index}] must be one of: ${stringEnumAllowedList(ExhaustiveDrawDeclarationStatus)}`,
        ),
      ) as [
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
      ];
      return {
        ...base,
        phase,
        declarationSeat,
        declarationStatuses,
      };
    }
    case KyokuTurnPhase.ClaimWindow:
      rejectFieldIfPresent(record, 'turnSeat', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'declarationSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      return {
        ...base,
        phase,
        lastDiscard: parseKyokuLastDiscard(record['lastDiscard']),
      };
    case KyokuTurnPhase.Ended:
      rejectFieldIfPresent(record, 'turnSeat', phase);
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'declarationSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      if (record['handEnd'] === undefined || record['handEnd'] === null) {
        throw new Error('kyoku.handEnd is required when phase is "ended"');
      }
      return {
        ...base,
        phase,
        handEnd: parseHandEndPublic(record['handEnd']),
      };
    default: {
      const _exhaustive: never = phase;
      throw new Error(`kyoku.phase is invalid: ${String(_exhaustive)}`);
    }
  }
}
