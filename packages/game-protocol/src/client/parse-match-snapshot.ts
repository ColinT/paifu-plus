/**
 * Shared `MatchSnapshot` contract (JSON-serializable). Server builds this type in memory;
 * clients validate inbound JSON with `parseMatchSnapshot` at the trust boundary.
 */

import { ExhaustiveDrawDeclarationMode } from '../exhaustive-draw-declaration-mode.js';
import { MatchGamePhase } from '../match-game-phase.js';
import type { GameAction } from '../game-action.js';
import { parseGameAction } from '../game-action.js';
import {
  parseNumberArrayOrThrow,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { parseKyokuPublic } from './parse-kyoku-public.js';
import { parsePlayerPublic, type PlayerPublic } from './parse-player-public.js';
import type { KyokuPublic } from './parse-kyoku-public.js';

export type MatchSnapshot = {
  readonly rulesetId: string;
  readonly revision: number;
  readonly gamePhase: MatchGamePhase;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly seats: readonly (PlayerPublic | null)[];
  readonly kyoku: KyokuPublic | null;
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
  const seats = record['seats'].map((seat) => (seat === null ? null : parsePlayerPublic(seat)));
  const legalActionsRaw = record['legalActions'];
  if (!Array.isArray(legalActionsRaw)) {
    throw new Error('snapshot.legalActions must be an array');
  }
  const legalActions: GameAction[] = legalActionsRaw.map((action) =>
    parseGameAction(action),
  );

  const concealedRaw = record['concealed'];
  const concealed =
    concealedRaw === null || concealedRaw === undefined
      ? null
      : parseNumberArrayOrThrow(concealedRaw, 'snapshot.concealed');

  const kyokuRaw = record['kyoku'] ?? null;
  const kyoku = kyokuRaw === null ? null : parseKyokuPublic(kyokuRaw);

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
