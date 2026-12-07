/**
 * Shared `MatchSnapshot` contract (JSON-serializable). Server builds this type in memory;
 * clients validate inbound JSON with `parseMatchSnapshot` at the trust boundary.
 */

import { ExhaustiveDrawDeclarationMode } from './exhaustive-draw-declaration-mode.js';
import { MatchGamePhase } from './match-game-phase.js';
import type { GameAction } from './game-action.js';
import { parseGameAction } from './game-action.js';
import {
  parseNumberArrayOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { parseKyoku, type Kyoku } from './parse-kyoku.js';
import { parsePlayer, type Player } from './parse-player.js';

export type MatchSnapshot = {
  readonly rulesetId: string;
  readonly revision: number;
  readonly gamePhase: MatchGamePhase;
  /** Ordered tile definition ids for decoding wire tile indices in this snapshot. */
  readonly tileCatalog: readonly string[];
  /** UI labels aligned with {@link tileCatalog} wire order (server-built; clients index by wire). */
  readonly tileLabels: readonly string[];
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly seats: readonly (Player | null)[];
  readonly kyoku: Kyoku | null;
  readonly selfSeat: number | null;
  readonly concealed: readonly number[] | null;
  readonly legalActions: readonly GameAction[];
};

function parseMatchGamePhase(raw: unknown): MatchGamePhase {
  return parseStringFromEnumOrThrow(
    raw,
    MatchGamePhase,
    `snapshot.gamePhase must be one of: ${stringEnumAllowedList(MatchGamePhase)}`,
  );
}

export function parseMatchSnapshot(raw: unknown): MatchSnapshot {
  const record = parseRecordOrThrow(raw, 'Match snapshot must be an object');
  if (!Array.isArray(record['seats']) || record['seats'].length !== 4) {
    throw new Error('snapshot.seats must be an array of length 4');
  }
  const seats = record['seats'].map((seat) => (seat === null ? null : parsePlayer(seat)));
  const legalActionsRaw = record['legalActions'];
  if (!Array.isArray(legalActionsRaw)) {
    throw new Error('snapshot.legalActions must be an array');
  }
  const legalActions: GameAction[] = legalActionsRaw.map((action) => parseGameAction(action));

  const concealedRaw = record['concealed'];
  const concealed =
    concealedRaw === null || concealedRaw === undefined
      ? null
      : parseNumberArrayOrThrow(concealedRaw, 'snapshot.concealed');

  const kyokuRaw = record['kyoku'] ?? null;
  const kyoku = kyokuRaw === null ? null : parseKyoku(kyokuRaw);

  const tileCatalogRaw = record['tileCatalog'];
  if (!Array.isArray(tileCatalogRaw)) {
    throw new Error('snapshot.tileCatalog must be an array');
  }
  const tileCatalog = tileCatalogRaw.map((entry, index) =>
    parseStringOrThrow(entry, `snapshot.tileCatalog[${index}] must be a string`),
  );

  const tileLabelsRaw = record['tileLabels'];
  if (!Array.isArray(tileLabelsRaw)) {
    throw new Error('snapshot.tileLabels must be an array');
  }
  if (tileLabelsRaw.length !== tileCatalog.length) {
    throw new Error('snapshot.tileLabels length must match snapshot.tileCatalog');
  }
  const tileLabels = tileLabelsRaw.map((entry, index) =>
    parseStringOrThrow(entry, `snapshot.tileLabels[${index}] must be a string`),
  );

  return {
    rulesetId: parseStringOrThrow(record['rulesetId'], 'snapshot.rulesetId must be a string'),
    revision: parseNumberOrThrow(record['revision'], 'snapshot.revision must be a number'),
    gamePhase: parseMatchGamePhase(record['gamePhase']),
    tileCatalog,
    tileLabels,
    exhaustiveDrawDeclarationMode: parseStringFromEnumOrThrow(
      record['exhaustiveDrawDeclarationMode'],
      ExhaustiveDrawDeclarationMode,
      `snapshot.exhaustiveDrawDeclarationMode must be one of: ${stringEnumAllowedList(ExhaustiveDrawDeclarationMode)}`,
    ),
    seats,
    kyoku,
    selfSeat:
      record['selfSeat'] === null
        ? null
        : parseNumberOrThrow(record['selfSeat'], 'snapshot.selfSeat must be a number or null'),
    concealed,
    legalActions,
  };
}
