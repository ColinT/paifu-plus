import { ExhaustiveDrawDeclarationStatus } from '../exhaustive-draw-declaration-status.js';
import { KyokuTurnPhase } from '../kyoku-turn-phase.js';
import type { HandEndPublicWire } from '../parse-hand-end-public-wire.js';
import { parseHandEndPublicWire } from '../parse-hand-end-public-wire.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { parseNumberArrayWire } from './parse-number-array-wire.js';

export type KyokuLastDiscardWire = {
  readonly tile: number;
  readonly seat: number;
};

type KyokuPublicWireBase = {
  readonly round: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly dealerSeat: number;
  readonly doraIndicators: readonly number[];
  readonly wallRemaining: number;
};

export type KyokuPublicWire =
  | (KyokuPublicWireBase & { readonly phase: KyokuTurnPhase.Waiting })
  | (KyokuPublicWireBase & { readonly phase: KyokuTurnPhase.Draw; readonly turnSeat: number })
  | (KyokuPublicWireBase & { readonly phase: KyokuTurnPhase.Discard; readonly turnSeat: number })
  | (KyokuPublicWireBase & {
      readonly phase: KyokuTurnPhase.ClaimWindow;
      readonly lastDiscard: KyokuLastDiscardWire;
    })
  | (KyokuPublicWireBase & {
      readonly phase: KyokuTurnPhase.ExhaustiveDraw;
      readonly declarationSeat: number;
      readonly declarationStatuses: readonly [
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
      ];
    })
  | (KyokuPublicWireBase & {
      readonly phase: KyokuTurnPhase.Ended;
      readonly handEnd: HandEndPublicWire;
    });

function parseKyokuPublicWireBase(record: Record<string, unknown>): KyokuPublicWireBase {
  return {
    round: parseNumberOrThrow(record['round'], 'kyoku.round must be a number'),
    honba: parseNumberOrThrow(record['honba'], 'kyoku.honba must be a number'),
    riichiSticks: parseNumberOrThrow(record['riichiSticks'], 'kyoku.riichiSticks must be a number'),
    dealerSeat: parseNumberOrThrow(record['dealerSeat'], 'kyoku.dealerSeat must be a number'),
    doraIndicators: parseNumberArrayWire(record['doraIndicators'], 'kyoku.doraIndicators'),
    wallRemaining: parseNumberOrThrow(
      record['wallRemaining'],
      'kyoku.wallRemaining must be a number',
    ),
  };
}

function parseKyokuLastDiscardWire(raw: unknown): KyokuLastDiscardWire {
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

export function parseKyokuPublicWire(raw: unknown): KyokuPublicWire {
  const record = parseRecordOrThrow(raw, 'snapshot.kyoku must be an object');
  const base = parseKyokuPublicWireBase(record);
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
        lastDiscard: parseKyokuLastDiscardWire(record['lastDiscard']),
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
        handEnd: parseHandEndPublicWire(record['handEnd']),
      };
    default: {
      const _exhaustive: never = phase;
      throw new Error(`kyoku.phase is invalid: ${String(_exhaustive)}`);
    }
  }
}
