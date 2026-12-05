/**
 * Client-side parsing for server → client match snapshots.
 * The game-server builds snapshots in memory and only serializes outbound JSON; it never parses them back.
 */

import { ExhaustiveDrawDeclarationMode } from '../exhaustive-draw-declaration-mode.js';
import { MatchGamePhase } from '../match-game-phase.js';
import type { GameActionWire } from '../game-action-wire.js';
import { parseGameActionWire } from '../game-action-wire.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { parseKyokuPublicWire } from './parse-kyoku-public-wire.js';
import { parseNumberArrayWire } from './parse-number-array-wire.js';
import { parsePlayerPublicWire, type PlayerPublicWire } from './parse-player-public-wire.js';
import type { KyokuPublicWire } from './parse-kyoku-public-wire.js';

export type MatchSnapshotWire = {
  readonly rulesetId: string;
  readonly revision: number;
  readonly gamePhase: MatchGamePhase;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly seats: readonly (PlayerPublicWire | null)[];
  readonly kyoku: KyokuPublicWire | null;
  readonly selfSeat: number | null;
  readonly concealed: readonly number[] | null;
  readonly legalActions: readonly GameActionWire[];
};

function parseMatchGamePhase(raw: unknown): MatchGamePhase {
  return parseStringFromEnumOrThrow(
    raw,
    MatchGamePhase,
    `snapshot.gamePhase must be one of: ${stringEnumAllowedList(MatchGamePhase)}`,
  );
}

export function parseMatchSnapshotWire(raw: unknown): MatchSnapshotWire {
  const record = parseRecordOrThrow(raw, 'Match snapshot must be an object');
  if (!Array.isArray(record['seats']) || record['seats'].length !== 4) {
    throw new Error('snapshot.seats must be an array of length 4');
  }
  const seats = record['seats'].map((seat) => (seat === null ? null : parsePlayerPublicWire(seat)));
  const legalActionsRaw = record['legalActions'];
  if (!Array.isArray(legalActionsRaw)) {
    throw new Error('snapshot.legalActions must be an array');
  }
  const legalActions: GameActionWire[] = legalActionsRaw.map((action) =>
    parseGameActionWire(action),
  );

  const concealedRaw = record['concealed'];
  const concealed =
    concealedRaw === null || concealedRaw === undefined
      ? null
      : parseNumberArrayWire(concealedRaw, 'snapshot.concealed');

  const kyokuRaw = record['kyoku'] ?? null;
  const kyoku = kyokuRaw === null ? null : parseKyokuPublicWire(kyokuRaw);

  return {
    rulesetId: parseStringOrThrow(record['rulesetId'], 'snapshot.rulesetId must be a string'),
    revision: parseNumberOrThrow(record['revision'], 'snapshot.revision must be a number'),
    gamePhase: parseMatchGamePhase(record['gamePhase']),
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
