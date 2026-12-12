import { ExhaustiveDrawDeclarationStatus } from './exhaustive-draw-declaration-status.js';
import { KyokuTurnPhase } from './kyoku-turn-phase.js';
import type { HandEnd } from './parse-hand-end.js';
import { parseHandEndInCatalog } from './parse-hand-end.js';
import {
  parseNumberArrayOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { parseOriginalSeat } from './parse-original-seat.js';
import { OriginalSeat } from './original-seat.js';
import { TileId } from '@paifu/tiles';
import { parseWireTileIdInCatalog, type TileCatalogMembership } from './parse-tile-id.js';

export type KyokuLastDiscard = {
  readonly tileId: TileId;
  readonly seat: OriginalSeat;
};

/** Six-sided dice rolled to determine the wall break point. */
export type KyokuDiceRoll = {
  readonly values: readonly number[];
  readonly total: number;
};

/** Where the dice roll broke the combined wall ring (perimeter order East, North, West, South). */
export type KyokuWallBreak = {
  readonly brokenOriginalSeat: OriginalSeat;
  readonly stackIndexFromPlayerRight: number;
};

type KyokuBase = {
  readonly round: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly dealerOriginalSeat: OriginalSeat;
  readonly diceRoll: KyokuDiceRoll;
  readonly wallBreak: KyokuWallBreak;
  readonly doraIndicators: readonly TileId[];
  readonly wallRemaining: number;
};

export type Kyoku =
  | (KyokuBase & { readonly phase: KyokuTurnPhase.Waiting })
  | (KyokuBase & { readonly phase: KyokuTurnPhase.Draw; readonly turnOriginalSeat: OriginalSeat })
  | (KyokuBase & {
      readonly phase: KyokuTurnPhase.Discard;
      readonly turnOriginalSeat: OriginalSeat;
    })
  | (KyokuBase & {
      readonly phase: KyokuTurnPhase.ClaimWindow;
      readonly lastDiscard: KyokuLastDiscard;
    })
  | (KyokuBase & {
      readonly phase: KyokuTurnPhase.ExhaustiveDraw;
      readonly declarationOriginalSeat: OriginalSeat;
      readonly declarationStatuses: readonly [
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
        ExhaustiveDrawDeclarationStatus,
      ];
    })
  | (KyokuBase & {
      readonly phase: KyokuTurnPhase.Ended;
      readonly handEnd: HandEnd;
    });

function parseKyokuBase(
  record: Record<string, unknown>,
  catalog: TileCatalogMembership,
): KyokuBase {
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  const tileIdsAllowed = stringEnumAllowedList(TileId);
  return {
    round: parseNumberOrThrow(record['round'], 'kyoku.round must be a number'),
    honba: parseNumberOrThrow(record['honba'], 'kyoku.honba must be a number'),
    riichiSticks: parseNumberOrThrow(record['riichiSticks'], 'kyoku.riichiSticks must be a number'),
    dealerOriginalSeat: parseOriginalSeat(
      record['dealerOriginalSeat'],
      `kyoku.dealerOriginalSeat must be one of: ${originalSeatsAllowed}`,
    ),
    diceRoll: parseKyokuDiceRoll(record['diceRoll']),
    wallBreak: parseKyokuWallBreak(record['wallBreak'], originalSeatsAllowed),
    doraIndicators: parseKyokuDoraIndicators(record['doraIndicators'], catalog, tileIdsAllowed),
    wallRemaining: parseNumberOrThrow(
      record['wallRemaining'],
      'kyoku.wallRemaining must be a number',
    ),
  };
}

function parseKyokuDoraIndicators(
  raw: unknown,
  catalog: TileCatalogMembership,
  tileIdsAllowed: string,
): readonly TileId[] {
  if (!Array.isArray(raw)) {
    throw new Error('kyoku.doraIndicators must be an array');
  }
  return raw.map((entry, index) =>
    parseWireTileIdInCatalog(
      entry,
      catalog,
      `kyoku.doraIndicators[${index}] must be one of: ${tileIdsAllowed}`,
      (tileId) => `kyoku.doraIndicators[${index}] id "${tileId}" is not in snapshot.tileCatalog`,
    ),
  );
}

function parseKyokuDiceRoll(raw: unknown): KyokuDiceRoll {
  const diceRollRecord = parseRecordOrThrow(raw, 'kyoku.diceRoll must be an object');
  return {
    values: parseNumberArrayOrThrow(diceRollRecord['values'], 'kyoku.diceRoll.values'),
    total: parseNumberOrThrow(diceRollRecord['total'], 'kyoku.diceRoll.total must be a number'),
  };
}

function parseKyokuWallBreak(raw: unknown, originalSeatsAllowed: string): KyokuWallBreak {
  const wallBreakRecord = parseRecordOrThrow(raw, 'kyoku.wallBreak must be an object');
  return {
    brokenOriginalSeat: parseOriginalSeat(
      wallBreakRecord['brokenOriginalSeat'],
      `kyoku.wallBreak.brokenOriginalSeat must be one of: ${originalSeatsAllowed}`,
    ),
    stackIndexFromPlayerRight: parseNumberOrThrow(
      wallBreakRecord['stackIndexFromPlayerRight'],
      'kyoku.wallBreak.stackIndexFromPlayerRight must be a number',
    ),
  };
}

function parseKyokuLastDiscard(raw: unknown, catalog: TileCatalogMembership): KyokuLastDiscard {
  const discardRecord = parseRecordOrThrow(raw, 'kyoku.lastDiscard must be an object');
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  const tileIdsAllowed = stringEnumAllowedList(TileId);
  return {
    tileId: parseWireTileIdInCatalog(
      discardRecord['tileId'],
      catalog,
      `kyoku.lastDiscard.tileId must be one of: ${tileIdsAllowed}`,
      (tileId) => `kyoku.lastDiscard.tileId "${tileId}" is not in snapshot.tileCatalog`,
    ),
    seat: parseOriginalSeat(
      discardRecord['seat'],
      `kyoku.lastDiscard.seat must be one of: ${originalSeatsAllowed}`,
    ),
  };
}

function requireTurnOriginalSeat(record: Record<string, unknown>, phase: string): OriginalSeat {
  const turnOriginalSeat = record['turnOriginalSeat'];
  if (turnOriginalSeat === undefined || turnOriginalSeat === null) {
    throw new Error(`kyoku.turnOriginalSeat is required when phase is "${phase}"`);
  }
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  return parseOriginalSeat(
    turnOriginalSeat,
    `kyoku.turnOriginalSeat must be one of: ${originalSeatsAllowed}`,
  );
}

function rejectFieldIfPresent(record: Record<string, unknown>, field: string, phase: string): void {
  if (record[field] !== undefined && record[field] !== null) {
    throw new Error(`kyoku.${field} must not be set when phase is "${phase}"`);
  }
}

export function parseKyoku(raw: unknown, catalog: TileCatalogMembership): Kyoku {
  const record = parseRecordOrThrow(raw, 'snapshot.kyoku must be an object');
  const base = parseKyokuBase(record, catalog);
  const phase = parseStringFromEnumOrThrow(
    record['phase'],
    KyokuTurnPhase,
    `kyoku.phase must be one of: ${stringEnumAllowedList(KyokuTurnPhase)}`,
  );

  switch (phase) {
    case KyokuTurnPhase.Waiting:
      rejectFieldIfPresent(record, 'turnOriginalSeat', phase);
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'declarationOriginalSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      return { ...base, phase };
    case KyokuTurnPhase.Draw:
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'declarationOriginalSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      return { ...base, phase, turnOriginalSeat: requireTurnOriginalSeat(record, phase) };
    case KyokuTurnPhase.Discard:
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'declarationOriginalSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      return { ...base, phase, turnOriginalSeat: requireTurnOriginalSeat(record, phase) };
    case KyokuTurnPhase.ExhaustiveDraw: {
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'turnOriginalSeat', phase);
      const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
      const declarationOriginalSeat = parseOriginalSeat(
        record['declarationOriginalSeat'],
        `kyoku.declarationOriginalSeat must be one of: ${originalSeatsAllowed}`,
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
        declarationOriginalSeat,
        declarationStatuses,
      };
    }
    case KyokuTurnPhase.ClaimWindow:
      rejectFieldIfPresent(record, 'turnOriginalSeat', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'declarationOriginalSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      return {
        ...base,
        phase,
        lastDiscard: parseKyokuLastDiscard(record['lastDiscard'], catalog),
      };
    case KyokuTurnPhase.Ended:
      rejectFieldIfPresent(record, 'turnOriginalSeat', phase);
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'declarationOriginalSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      if (record['handEnd'] === undefined || record['handEnd'] === null) {
        throw new Error('kyoku.handEnd is required when phase is "ended"');
      }
      return {
        ...base,
        phase,
        handEnd: parseHandEndInCatalog(record['handEnd'], catalog),
      };
    default: {
      const _exhaustive: never = phase;
      throw new Error(`kyoku.phase is invalid: ${String(_exhaustive)}`);
    }
  }
}
