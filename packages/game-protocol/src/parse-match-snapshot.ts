/**
 * Shared `MatchSnapshot` contract (JSON-serializable). Server builds this type in memory;
 * clients validate inbound JSON with `parseMatchSnapshot` at the trust boundary.
 */

import { ExhaustiveDrawDeclarationMode } from './exhaustive-draw-declaration-mode.js';
import { MatchGamePhase } from './match-game-phase.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import type { MatchSnapshotHand } from './parse-match-snapshot-hand.js';
import { parseMatchSnapshotHand } from './parse-match-snapshot-hand.js';
import type { SnapshotSeatState } from './parse-match-snapshot-seat-state.js';
import { parseSnapshotSeatStates } from './parse-match-snapshot-seat-state.js';

export type MatchSnapshot = {
  readonly rulesetId: string;
  readonly revision: number;
  readonly gamePhase: MatchGamePhase;
  /** Ordered tile definition ids for decoding wire tile indices in this snapshot. */
  readonly tileCatalog: readonly string[];
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly seats: readonly SnapshotSeatState[];
  readonly hand: MatchSnapshotHand;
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
  const seats: readonly SnapshotSeatState[] = parseSnapshotSeatStates(record['seats']);

  const tileCatalogRaw = record['tileCatalog'];
  if (!Array.isArray(tileCatalogRaw)) {
    throw new Error('snapshot.tileCatalog must be an array');
  }
  const tileCatalog = tileCatalogRaw.map((entry, index) =>
    parseStringOrThrow(entry, `snapshot.tileCatalog[${index}] must be a string`),
  );

  const hand = parseMatchSnapshotHand(record);

  return {
    rulesetId: parseStringOrThrow(record['rulesetId'], 'snapshot.rulesetId must be a string'),
    revision: parseNumberOrThrow(record['revision'], 'snapshot.revision must be a number'),
    gamePhase: parseMatchGamePhase(record['gamePhase']),
    tileCatalog,
    exhaustiveDrawDeclarationMode: parseStringFromEnumOrThrow(
      record['exhaustiveDrawDeclarationMode'],
      ExhaustiveDrawDeclarationMode,
      `snapshot.exhaustiveDrawDeclarationMode must be one of: ${stringEnumAllowedList(ExhaustiveDrawDeclarationMode)}`,
    ),
    seats,
    hand,
  };
}
