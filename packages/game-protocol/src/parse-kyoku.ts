import { ExhaustiveDrawDeclarationStatus } from './exhaustive-draw-declaration-status.js';
import { KyokuTurnPhase } from './kyoku-turn-phase.js';
import type { HandEnd } from './parse-hand-end.js';
import { parseHandEndInCatalog } from './parse-hand-end.js';
import {
  parseBooleanOrThrow,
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
import type { ConcealedTileWire } from './concealed-tile-wire.js';
import { parseConcealedTileWire } from './concealed-tile-wire.js';
import { ConcealedTileVisibility } from './concealed-tile-visibility.js';
import { parseKyokuRemainingWallSlots } from './parse-wall-remaining-slots.js';
import type { WallRemainingSlotWire } from './wall-remaining-slot-wire.js';

export type KyokuLastDiscard = {
  readonly tileId: TileId;
  readonly seat: OriginalSeat;
};

/** Where the single most recently discarded tile sits right now. */
export enum LatestDiscardOrCallLocationKind {
  /** Still sitting in the discarder's pond, uncalled. */
  Pond = 'pond',
  /** Claimed into an open meld; the called tile is in this seat's newest meld. */
  Meld = 'meld',
}

export type LatestDiscardOrCallLocation =
  | { readonly kind: LatestDiscardOrCallLocationKind.Pond; readonly seat: OriginalSeat }
  | {
      readonly kind: LatestDiscardOrCallLocationKind.Meld;
      readonly seat: OriginalSeat;
      /**
       * Ankan, daiminkan, and kakan all draw a replacement tile as part of forming the meld —
       * unlike pon/chi, which form the meld entirely from the called tile plus concealed tiles.
       * Distinguishes the two for {@link getIsAwaitingDiscardAfterCallForSeat}: only a
       * non-kan meld leaves the caller with nothing newly drawn to show in a tsumo slot.
       */
      readonly isKan: boolean;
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
  readonly doraIndicatorTileIds: readonly TileId[];
  /** Perimeter stack index (0..stacksPerSide×4−1) for each {@link doraIndicatorTileIds} entry; top tile on that stack. */
  readonly doraIndicatorPerimeterStackIndices: readonly number[];
  /** Trailing dead-wall slots in draw order; only publicly revealed tiles are {@link ConcealedTileVisibility.Shown}. */
  readonly deadWallTiles: readonly ConcealedTileWire[];
  /** Count of tiles left in the live wall segment; identities are not on the snapshot wire. */
  readonly wallRemaining: number;
  /** Remaining wall tiles for 3D table rendering (physical stack + concealment from kernel wall). */
  readonly remainingWallSlots: readonly WallRemainingSlotWire[];
};

export type Kyoku =
  | (KyokuBase & { readonly phase: KyokuTurnPhase.Waiting })
  | (KyokuBase & {
      readonly phase: KyokuTurnPhase.Draw;
      readonly turnOriginalSeat: OriginalSeat;
      /** `null` only before the very first discard of the hand. */
      readonly latestDiscardOrCall: LatestDiscardOrCallLocation | null;
    })
  | (KyokuBase & {
      readonly phase: KyokuTurnPhase.Discard;
      readonly turnOriginalSeat: OriginalSeat;
      /** `null` only before the very first discard of the hand. */
      readonly latestDiscardOrCall: LatestDiscardOrCallLocation | null;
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
    doraIndicatorTileIds: parseKyokuDoraIndicatorTileIds(
      record['doraIndicatorTileIds'],
      catalog,
      tileIdsAllowed,
    ),
    doraIndicatorPerimeterStackIndices: parseKyokuDoraIndicatorPerimeterStackIndices(
      record['doraIndicatorPerimeterStackIndices'],
      record['doraIndicatorTileIds'],
    ),
    deadWallTiles: parseKyokuDeadWallTiles(record['deadWallTiles'], catalog, tileIdsAllowed),
    wallRemaining: parseNumberOrThrow(
      record['wallRemaining'],
      'kyoku.wallRemaining must be a number',
    ),
    remainingWallSlots: parseKyokuRemainingWallSlots(record['remainingWallSlots'], catalog),
  };
}

function parseKyokuDoraIndicatorTileIds(
  raw: unknown,
  catalog: TileCatalogMembership,
  tileIdsAllowed: string,
): readonly TileId[] {
  if (!Array.isArray(raw)) {
    throw new Error('kyoku.doraIndicatorTileIds must be an array');
  }
  return raw.map((entry, index) =>
    parseWireTileIdInCatalog(
      entry,
      catalog,
      `kyoku.doraIndicatorTileIds[${index}] must be one of: ${tileIdsAllowed}`,
      (tileId) =>
        `kyoku.doraIndicatorTileIds[${index}] id "${tileId}" is not in snapshot.tileCatalog`,
    ),
  );
}

function parseKyokuDoraIndicatorPerimeterStackIndices(
  raw: unknown,
  doraIndicatorTileIdsRaw: unknown,
): readonly number[] {
  const doraCount = Array.isArray(doraIndicatorTileIdsRaw) ? doraIndicatorTileIdsRaw.length : 0;
  if (raw === undefined) {
    if (doraCount === 0) {
      return [];
    }
    throw new Error('kyoku.doraIndicatorPerimeterStackIndices must be an array');
  }
  if (!Array.isArray(raw)) {
    throw new Error('kyoku.doraIndicatorPerimeterStackIndices must be an array');
  }
  const parsed = raw.map((entry, index) =>
    parseNumberOrThrow(
      entry,
      `kyoku.doraIndicatorPerimeterStackIndices[${index}] must be a number`,
    ),
  );
  if (parsed.length !== doraCount) {
    throw new Error(
      'kyoku.doraIndicatorPerimeterStackIndices length must match doraIndicatorTileIds',
    );
  }
  return parsed;
}

function parseKyokuDeadWallTiles(
  raw: unknown,
  catalog: TileCatalogMembership,
  tileIdsAllowed: string,
): readonly ConcealedTileWire[] {
  if (raw === undefined) {
    return [];
  }
  if (!Array.isArray(raw)) {
    throw new Error('kyoku.deadWallTiles must be an array');
  }
  const kindAllowed = stringEnumAllowedList(ConcealedTileVisibility);
  return raw.map((entry, index) =>
    parseConcealedTileWire(
      entry,
      catalog,
      `kyoku.deadWallTiles[${index}] must be an object`,
      `kyoku.deadWallTiles[${index}].kind must be one of: ${kindAllowed}`,
      `kyoku.deadWallTiles[${index}].tileId must be one of: ${tileIdsAllowed}`,
      (tileId) =>
        `kyoku.deadWallTiles[${index}].tileId id "${tileId}" is not in snapshot.tileCatalog`,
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

function parseLatestDiscardOrCallLocation(raw: unknown): LatestDiscardOrCallLocation | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const record = parseRecordOrThrow(raw, 'kyoku.latestDiscardOrCall must be an object');
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  const kind = parseStringFromEnumOrThrow(
    record['kind'],
    LatestDiscardOrCallLocationKind,
    `kyoku.latestDiscardOrCall.kind must be one of: ${stringEnumAllowedList(LatestDiscardOrCallLocationKind)}`,
  );
  const seat = parseOriginalSeat(
    record['seat'],
    `kyoku.latestDiscardOrCall.seat must be one of: ${originalSeatsAllowed}`,
  );
  if (kind === LatestDiscardOrCallLocationKind.Pond) {
    return { kind, seat };
  }
  return {
    kind,
    seat,
    isKan: parseBooleanOrThrow(
      record['isKan'],
      'kyoku.latestDiscardOrCall.isKan must be a boolean',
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
      return {
        ...base,
        phase,
        turnOriginalSeat: requireTurnOriginalSeat(record, phase),
        latestDiscardOrCall: parseLatestDiscardOrCallLocation(record['latestDiscardOrCall']),
      };
    case KyokuTurnPhase.Discard:
      rejectFieldIfPresent(record, 'lastDiscard', phase);
      rejectFieldIfPresent(record, 'handEnd', phase);
      rejectFieldIfPresent(record, 'declarationOriginalSeat', phase);
      rejectFieldIfPresent(record, 'declarationStatuses', phase);
      return {
        ...base,
        phase,
        turnOriginalSeat: requireTurnOriginalSeat(record, phase),
        latestDiscardOrCall: parseLatestDiscardOrCallLocation(record['latestDiscardOrCall']),
      };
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

/**
 * Where the single most recently discarded tile sits right now (pond, or once claimed, an open
 * meld), read directly off the authoritative `kyoku` (no snapshot-to-snapshot history, so it
 * stays correct even when several turns are coalesced into one client render). Exact during
 * {@link KyokuTurnPhase.ClaimWindow} (always still in the discarder's pond at that point); during
 * {@link KyokuTurnPhase.Draw} / {@link KyokuTurnPhase.Discard} it is carried on `kyoku` itself,
 * since the seat immediately before `turnOriginalSeat` is only the discarder when nobody called
 * — the call winner can be any seat, not just the discarder's clockwise neighbor. `null` when
 * there is no discard yet this hand, or once the hand has ended.
 */
export function getLatestDiscardOrCallLocationForKyoku(
  kyoku: Kyoku,
): LatestDiscardOrCallLocation | null {
  switch (kyoku.phase) {
    case KyokuTurnPhase.ClaimWindow:
      return { kind: LatestDiscardOrCallLocationKind.Pond, seat: kyoku.lastDiscard.seat };
    case KyokuTurnPhase.Draw:
    case KyokuTurnPhase.Discard:
      return kyoku.latestDiscardOrCall;
    case KyokuTurnPhase.Waiting:
    case KyokuTurnPhase.ExhaustiveDraw:
    case KyokuTurnPhase.Ended:
      return null;
    default: {
      const _exhaustive: never = kyoku;
      throw new Error(`kyoku invariant: unknown phase ${String(_exhaustive)}`);
    }
  }
}

/**
 * Whether `originalSeat` is sitting in {@link KyokuTurnPhase.Discard} right now because it just
 * won an open call (pon / chi) — not because it drew a tile from the wall. Ankan, daiminkan, and
 * kakan also leave the caller in {@link KyokuTurnPhase.Discard} with a `Meld` location, but they
 * each draw a replacement tile ({@link LatestDiscardOrCallLocation}'s `isKan`), so they are
 * excluded here. A seat's concealed tile count plus its open-meld tile count reaches the
 * complete hand size in every one of these cases, so callers that render a "newly drawn" tile
 * (tsumo gap, draw-in animation) must check this first and skip that treatment when it is `true`.
 */
export function getIsAwaitingDiscardAfterCallForSeat(
  kyoku: Kyoku,
  originalSeat: OriginalSeat,
): boolean {
  if (kyoku.phase !== KyokuTurnPhase.Discard || kyoku.turnOriginalSeat !== originalSeat) {
    return false;
  }
  const latestDiscardOrCall = kyoku.latestDiscardOrCall;
  return (
    latestDiscardOrCall !== null &&
    latestDiscardOrCall.kind === LatestDiscardOrCallLocationKind.Meld &&
    latestDiscardOrCall.seat === originalSeat &&
    !latestDiscardOrCall.isKan
  );
}
