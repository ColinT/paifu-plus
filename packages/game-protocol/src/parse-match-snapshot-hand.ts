import {
  parseNumberArrayOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import type { GameAction } from './game-action.js';
import { parseGameAction } from './game-action.js';
import { MatchSnapshotHandKind } from './match-snapshot-hand-kind.js';
import { parseKyoku, type Kyoku } from './parse-kyoku.js';

export type MatchSnapshotHandAbsent = {
  readonly kind: MatchSnapshotHandKind.Absent;
};

export type MatchSnapshotHandShown = {
  readonly kind: MatchSnapshotHandKind.Shown;
  readonly kyoku: Kyoku;
  readonly selfSeat: number;
  readonly concealed: readonly number[];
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

function parseHandShown(record: Record<string, unknown>): MatchSnapshotHandShown {
  const kyokuRaw = record['kyoku'];
  if (kyokuRaw === null || kyokuRaw === undefined) {
    throw new Error('snapshot.hand.kyoku must be an object when hand is shown');
  }
  const legalActionsRaw = record['legalActions'];
  if (!Array.isArray(legalActionsRaw)) {
    throw new Error('snapshot.hand.legalActions must be an array');
  }
  const legalActions: GameAction[] = legalActionsRaw.map((action) => parseGameAction(action));
  const concealed = parseNumberArrayOrThrow(record['concealed'], 'snapshot.hand.concealed');

  return {
    kind: MatchSnapshotHandKind.Shown,
    kyoku: parseKyoku(kyokuRaw),
    selfSeat: parseNumberOrThrow(record['selfSeat'], 'snapshot.hand.selfSeat must be a number'),
    concealed,
    legalActions,
  };
}

/** Parses `snapshot.hand`, or legacy top-level kyoku / selfSeat / concealed / legalActions. */
export function parseMatchSnapshotHand(record: Record<string, unknown>): MatchSnapshotHand {
  const handRaw = record['hand'];
  if (handRaw !== null && handRaw !== undefined) {
    const handRecord = parseRecordOrThrow(handRaw, 'snapshot.hand must be an object');
    const kind = parseMatchSnapshotHandKind(handRecord['kind']);
    if (kind === MatchSnapshotHandKind.Absent) {
      return { kind: MatchSnapshotHandKind.Absent };
    }
    return parseHandShown(handRecord);
  }

  const kyokuRaw = record['kyoku'] ?? null;
  if (kyokuRaw === null) {
    return { kind: MatchSnapshotHandKind.Absent };
  }

  const legalActionsRaw = record['legalActions'];
  if (!Array.isArray(legalActionsRaw)) {
    throw new Error('snapshot.legalActions must be an array');
  }
  const legalActions: GameAction[] = legalActionsRaw.map((action) => parseGameAction(action));

  const concealedRaw = record['concealed'];
  const concealed =
    concealedRaw === null || concealedRaw === undefined
      ? []
      : parseNumberArrayOrThrow(concealedRaw, 'snapshot.concealed');

  const selfSeatRaw = record['selfSeat'];
  if (selfSeatRaw === null || selfSeatRaw === undefined) {
    throw new Error('snapshot.selfSeat must be a number when kyoku is present');
  }

  return {
    kind: MatchSnapshotHandKind.Shown,
    kyoku: parseKyoku(kyokuRaw),
    selfSeat: parseNumberOrThrow(selfSeatRaw, 'snapshot.selfSeat must be a number'),
    concealed,
    legalActions,
  };
}
