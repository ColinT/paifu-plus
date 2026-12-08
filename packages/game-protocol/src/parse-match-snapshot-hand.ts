import {
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { TileId } from '@paifu/tiles';
import type { ConcealedTileWire } from './concealed-tile-wire.js';
import { parseConcealedTileWireArray } from './concealed-tile-wire.js';
import { ConcealedTileVisibility } from './concealed-tile-visibility.js';
import type { GameAction } from './game-action.js';
import { parseGameActionInCatalog } from './game-action.js';
import { MatchSnapshotHandKind } from './match-snapshot-hand-kind.js';
import { parseKyoku, type Kyoku } from './parse-kyoku.js';
import { parseOriginalSeat } from './parse-original-seat.js';
import { OriginalSeat } from './original-seat.js';
import type { TileCatalogMembership } from './parse-tile-id.js';

export type MatchSnapshotHandAbsent = {
  readonly kind: MatchSnapshotHandKind.Absent;
};

export type MatchSnapshotHandShown = {
  readonly kind: MatchSnapshotHandKind.Shown;
  readonly kyoku: Kyoku;
  readonly selfOriginalSeat: OriginalSeat;
  readonly concealed: readonly ConcealedTileWire[];
  readonly legalActions: readonly GameAction[];
};

export type MatchSnapshotHand = MatchSnapshotHandAbsent | MatchSnapshotHandShown;

function parseMatchSnapshotHandKind(raw: unknown): MatchSnapshotHandKind {
  return parseStringFromEnumOrThrow(
    raw,
    MatchSnapshotHandKind,
    `snapshot.hand.kind must be one of: ${stringEnumAllowedList(MatchSnapshotHandKind)}`,
  );
}

function concealedSlotErrorMessages(
  fieldPrefix: string,
  index: number,
  tileIdsAllowed: string,
): {
  readonly notObject: string;
  readonly kindInvalid: string;
  readonly invalidTileId: string;
  readonly notInCatalog: (tileId: TileId) => string;
} {
  const prefix = `${fieldPrefix}[${index}]`;
  const kindAllowed = stringEnumAllowedList(ConcealedTileVisibility);
  return {
    notObject: `${prefix} must be an object`,
    kindInvalid: `${prefix}.kind must be one of: ${kindAllowed}`,
    invalidTileId: `${prefix}.tile must be one of: ${tileIdsAllowed}`,
    notInCatalog: (tileId) => `${prefix}.tile id "${tileId}" is not in snapshot.tileCatalog`,
  };
}

function parseHandShown(
  record: Record<string, unknown>,
  catalog: TileCatalogMembership,
): MatchSnapshotHandShown {
  const kyokuRaw = record['kyoku'];
  if (kyokuRaw === null || kyokuRaw === undefined) {
    throw new Error('snapshot.hand.kyoku must be an object when hand is shown');
  }
  const legalActionsRaw = record['legalActions'];
  if (!Array.isArray(legalActionsRaw)) {
    throw new Error('snapshot.hand.legalActions must be an array');
  }
  const legalActions: GameAction[] = legalActionsRaw.map((action) =>
    parseGameActionInCatalog(action, catalog),
  );
  const tileIdsAllowed = stringEnumAllowedList(TileId);
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  const concealed = parseConcealedTileWireArray(
    record['concealed'],
    catalog,
    'snapshot.hand.concealed must be an array',
    (index) => concealedSlotErrorMessages('snapshot.hand.concealed', index, tileIdsAllowed),
  );

  return {
    kind: MatchSnapshotHandKind.Shown,
    kyoku: parseKyoku(kyokuRaw, catalog),
    selfOriginalSeat: parseOriginalSeat(
      record['selfOriginalSeat'],
      `snapshot.hand.selfOriginalSeat must be one of: ${originalSeatsAllowed}`,
    ),
    concealed,
    legalActions,
  };
}

/** Parses `snapshot.hand`, or legacy top-level kyoku / selfOriginalSeat / concealed / legalActions. */
export function parseMatchSnapshotHand(
  record: Record<string, unknown>,
  catalog: TileCatalogMembership,
): MatchSnapshotHand {
  const handRaw = record['hand'];
  if (handRaw !== null && handRaw !== undefined) {
    const handRecord = parseRecordOrThrow(handRaw, 'snapshot.hand must be an object');
    const kind = parseMatchSnapshotHandKind(handRecord['kind']);
    if (kind === MatchSnapshotHandKind.Absent) {
      return { kind: MatchSnapshotHandKind.Absent };
    }
    return parseHandShown(handRecord, catalog);
  }

  const kyokuRaw = record['kyoku'] ?? null;
  if (kyokuRaw === null) {
    return { kind: MatchSnapshotHandKind.Absent };
  }

  const legalActionsRaw = record['legalActions'];
  if (!Array.isArray(legalActionsRaw)) {
    throw new Error('snapshot.legalActions must be an array');
  }
  const legalActions: GameAction[] = legalActionsRaw.map((action) =>
    parseGameActionInCatalog(action, catalog),
  );

  const tileIdsAllowed = stringEnumAllowedList(TileId);
  const originalSeatsAllowed = stringEnumAllowedList(OriginalSeat);
  const concealedRaw = record['concealed'];
  const concealed =
    concealedRaw === null || concealedRaw === undefined
      ? []
      : parseConcealedTileWireArray(
          concealedRaw,
          catalog,
          'snapshot.concealed must be an array',
          (index) => concealedSlotErrorMessages('snapshot.concealed', index, tileIdsAllowed),
        );

  return {
    kind: MatchSnapshotHandKind.Shown,
    kyoku: parseKyoku(kyokuRaw, catalog),
    selfOriginalSeat: parseOriginalSeat(
      record['selfOriginalSeat'],
      `snapshot.selfOriginalSeat must be one of: ${originalSeatsAllowed}`,
    ),
    concealed,
    legalActions,
  };
}
