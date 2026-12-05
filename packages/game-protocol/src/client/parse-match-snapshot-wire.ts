/**
 * Client-side parsing for server → client match snapshots.
 * The game-server builds snapshots in memory and only serializes outbound JSON; it never parses them back.
 */

import { MATCH_GAME_PHASE_VALUES, MatchGamePhase } from '../match-game-phase.js';
import type { GameActionWire, MatchSnapshotWire } from '../message-types.js';
import { parseGameActionWire } from '../game-action-wire.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';
import { parseKyokuPublicWire } from './parse-kyoku-public-wire.js';
import { parseNumberArrayWire } from './parse-number-array-wire.js';
import { parsePlayerPublicWire } from './parse-player-public-wire.js';

function parseMatchGamePhase(raw: unknown): MatchGamePhase {
  const value = parseStringFromSetOrThrow(
    raw,
    MATCH_GAME_PHASE_VALUES,
    `snapshot.gamePhase must be one of: ${[...MATCH_GAME_PHASE_VALUES].join(', ')}`,
  );
  return value as MatchGamePhase;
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
