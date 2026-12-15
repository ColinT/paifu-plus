/**
 * Shared `MatchSnapshot` contract (JSON-serializable). Server builds this type in memory;
 * clients validate inbound JSON with `parseMatchSnapshot` at the trust boundary.
 */

import { TileId } from '@paifu/tiles';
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
import { getTileCatalogMembership, parseWireTileCatalog } from './parse-tile-id.js';

export type MatchSnapshot = {
  readonly rulesetId: string;
  /** Match wall shuffle seed (same value passed to deal generation). */
  readonly matchWallSeed: string;
  readonly revision: number;
  readonly gamePhase: MatchGamePhase;
  /** Ordered global tile ids allowed in this match (format manifest). */
  readonly tileCatalog: readonly TileId[];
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
  const tileCatalog = parseWireTileCatalog(record['tileCatalog']);
  const catalog = getTileCatalogMembership(tileCatalog);
  const seats: readonly SnapshotSeatState[] = parseSnapshotSeatStates(record['seats'], catalog);
  const hand = parseMatchSnapshotHand(record, catalog);

  return {
    rulesetId: parseStringOrThrow(record['rulesetId'], 'snapshot.rulesetId must be a string'),
    matchWallSeed: parseStringOrThrow(
      record['matchWallSeed'],
      'snapshot.matchWallSeed must be a string',
    ),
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
