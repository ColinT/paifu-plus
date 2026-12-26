/**
 * Shared `MatchSnapshot` contract (JSON-serializable). Server builds this type in memory;
 * clients validate inbound JSON with `parseMatchSnapshot` at the trust boundary.
 */

import { TileId } from '@paifu/tiles';
import { ExhaustiveDrawDeclarationMode } from './exhaustive-draw-declaration-mode.js';
import { OriginalSeatAssignmentMode } from './original-seat-assignment-mode.js';
import { OriginalSeatRandomizationMethod } from './original-seat-randomization-method.js';
import { RiichiInPlayDiscardMode } from './riichi-in-play-discard-mode.js';
import { MatchGamePhase } from './match-game-phase.js';
import { MatchSnapshotHandKind } from './match-snapshot-hand-kind.js';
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
import {
  parseMatchSnapshotHandEndReview,
  type MatchSnapshotHandEndReview,
} from './parse-match-snapshot-hand-end-review.js';

export type { MatchSnapshotHandEndReview } from './parse-match-snapshot-hand-end-review.js';

export type MatchSnapshot = {
  readonly rulesetId: string;
  readonly revision: number;
  readonly gamePhase: MatchGamePhase;
  /** Ordered global tile ids allowed in this match (format manifest). */
  readonly tileCatalog: readonly TileId[];
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly riichiInPlayDiscardMode: RiichiInPlayDiscardMode;
  readonly originalSeatAssignmentMode: OriginalSeatAssignmentMode;
  readonly originalSeatRandomizationMethod: OriginalSeatRandomizationMethod;
  readonly seats: readonly SnapshotSeatState[];
  readonly hand: MatchSnapshotHand;
  /** Present on in-hand snapshots only (opponent tedashi discard animation). */
  readonly opponentTedashiAnimationSeed?: string;
  /** Present while {@link MatchGamePhase.HandEnd} — dismiss gating and match-end extras. */
  readonly handEndReview?: MatchSnapshotHandEndReview;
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

  const snapshot: MatchSnapshot = {
    rulesetId: parseStringOrThrow(record['rulesetId'], 'snapshot.rulesetId must be a string'),
    revision: parseNumberOrThrow(record['revision'], 'snapshot.revision must be a number'),
    gamePhase: parseMatchGamePhase(record['gamePhase']),
    tileCatalog,
    exhaustiveDrawDeclarationMode: parseStringFromEnumOrThrow(
      record['exhaustiveDrawDeclarationMode'],
      ExhaustiveDrawDeclarationMode,
      `snapshot.exhaustiveDrawDeclarationMode must be one of: ${stringEnumAllowedList(ExhaustiveDrawDeclarationMode)}`,
    ),
    riichiInPlayDiscardMode: parseStringFromEnumOrThrow(
      record['riichiInPlayDiscardMode'],
      RiichiInPlayDiscardMode,
      `snapshot.riichiInPlayDiscardMode must be one of: ${stringEnumAllowedList(RiichiInPlayDiscardMode)}`,
    ),
    originalSeatAssignmentMode: parseStringFromEnumOrThrow(
      record['originalSeatAssignmentMode'],
      OriginalSeatAssignmentMode,
      `snapshot.originalSeatAssignmentMode must be one of: ${stringEnumAllowedList(OriginalSeatAssignmentMode)}`,
    ),
    originalSeatRandomizationMethod: parseStringFromEnumOrThrow(
      record['originalSeatRandomizationMethod'],
      OriginalSeatRandomizationMethod,
      `snapshot.originalSeatRandomizationMethod must be one of: ${stringEnumAllowedList(OriginalSeatRandomizationMethod)}`,
    ),
    seats,
    hand,
  };

  const handEndReviewRaw = record['handEndReview'];
  const handEndReview =
    handEndReviewRaw === undefined ? undefined : parseMatchSnapshotHandEndReview(handEndReviewRaw);

  if (hand.kind === MatchSnapshotHandKind.Shown) {
    return {
      ...snapshot,
      opponentTedashiAnimationSeed: parseStringOrThrow(
        record['opponentTedashiAnimationSeed'],
        'snapshot.opponentTedashiAnimationSeed must be a string',
      ),
      ...(handEndReview === undefined ? {} : { handEndReview }),
    };
  }

  if (handEndReview === undefined) {
    return snapshot;
  }
  return { ...snapshot, handEndReview };
}
