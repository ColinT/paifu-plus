/**
 * Client-side parsing for server → client match snapshots.
 * The game-server builds snapshots in memory and only serializes outbound JSON; it never parses them back.
 */

import { HAND_END_KIND_VALUES, HandEndKind } from '../hand-end-kind.js';
import { KYOKU_TURN_PHASE_VALUES, KyokuTurnPhase } from '../kyoku-turn-phase.js';
import { MATCH_GAME_PHASE_VALUES, MatchGamePhase } from '../match-game-phase.js';
import { MELD_KIND_VALUES, MeldKind } from '../meld-kind.js';
import type { HandEndPublicWire, HandEndYakuLineWire } from '../hand-end-public-wire.js';
import {
  ServerMessageType,
  type GameActionWire,
  type KyokuPublicWire,
  type MatchSnapshotServerMessageWire,
  type MatchSnapshotWire,
  type PlayerPublicWire,
} from '../message-types.js';
import { parseGameActionWire } from '../game-action-wire.js';
import {
  createStringSet,
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromSetOrThrow,
  parseStringOrThrow,
} from '@paifu/parse';

function parseMatchGamePhase(raw: unknown): MatchGamePhase {
  const value = parseStringFromSetOrThrow(
    raw,
    MATCH_GAME_PHASE_VALUES,
    `snapshot.gamePhase must be one of: ${[...MATCH_GAME_PHASE_VALUES].join(', ')}`,
  );
  return value as MatchGamePhase;
}

function parsePlayerPublicWire(raw: unknown): PlayerPublicWire | null {
  if (raw === null) return null;
  const record = parseRecordOrThrow(raw, 'seat entry must be an object or null');
  return {
    seat: parseNumberOrThrow(record['seat'], 'player.seat must be a number'),
    playerId: parseStringOrThrow(record['playerId'], 'player.playerId must be a string'),
    displayName: parseStringOrThrow(record['displayName'], 'player.displayName must be a string'),
    score: parseNumberOrThrow(record['score'], 'player.score must be a number'),
    riichi: record['riichi'] === true,
    melds: parseMelds(record['melds']),
    discards: parseDiscardPond(record['discards']),
    concealedCount: parseNumberOrThrow(
      record['concealedCount'],
      'player.concealedCount must be a number',
    ),
  };
}

function parseDiscardPond(raw: unknown): PlayerPublicWire['discards'] {
  if (!Array.isArray(raw)) throw new Error('player.discards must be an array');
  return raw.map((entry, index) => {
    const discardRecord = parseRecordOrThrow(entry, `player.discards[${index}] must be an object`);
    return {
      tile: parseNumberOrThrow(discardRecord['tile'], `discards[${index}].tile must be a number`),
      tsumogiri: discardRecord['tsumogiri'] === true,
    };
  });
}

function parseMelds(raw: unknown): PlayerPublicWire['melds'] {
  if (!Array.isArray(raw)) throw new Error('player.melds must be an array');
  return raw.map((entry, index) => {
    const meldRecord = parseRecordOrThrow(entry, `player.melds[${index}] must be an object`);
    return {
      kind: parseStringFromSetOrThrow(
        meldRecord['kind'],
        MELD_KIND_VALUES,
        `melds[${index}].kind must be one of: ${[...MELD_KIND_VALUES].join(', ')}`,
      ) as MeldKind,
      tiles: parseNumberArray(meldRecord['tiles'], `melds[${index}].tiles`),
      fromSeat:
        meldRecord['fromSeat'] === undefined
          ? undefined
          : parseNumberOrThrow(meldRecord['fromSeat'], `melds[${index}].fromSeat must be a number`),
    };
  });
}

function parseNumberArray(raw: unknown, label: string): number[] {
  if (!Array.isArray(raw)) throw new Error(`${label} must be an array`);
  return raw.map((value, index) =>
    parseNumberOrThrow(value, `${label}[${index}] must be a number`),
  );
}

function parseKyokuPublicWire(raw: unknown): KyokuPublicWire | null {
  if (raw === null) return null;
  const record = parseRecordOrThrow(raw, 'snapshot.kyoku must be an object or null');
  const lastDiscardRaw = record['lastDiscard'];
  let lastDiscard: KyokuPublicWire['lastDiscard'] = null;
  if (lastDiscardRaw !== null && lastDiscardRaw !== undefined) {
    const discardRecord = parseRecordOrThrow(lastDiscardRaw, 'kyoku.lastDiscard must be an object');
    lastDiscard = {
      tile: parseNumberOrThrow(discardRecord['tile'], 'lastDiscard.tile must be a number'),
      seat: parseNumberOrThrow(discardRecord['seat'], 'lastDiscard.seat must be a number'),
    };
  }
  const handEndRaw = record['handEnd'];
  const handEnd =
    handEndRaw === null || handEndRaw === undefined ? null : parseHandEndPublicWire(handEndRaw);

  return {
    round: parseNumberOrThrow(record['round'], 'kyoku.round must be a number'),
    honba: parseNumberOrThrow(record['honba'], 'kyoku.honba must be a number'),
    riichiSticks: parseNumberOrThrow(record['riichiSticks'], 'kyoku.riichiSticks must be a number'),
    dealerSeat: parseNumberOrThrow(record['dealerSeat'], 'kyoku.dealerSeat must be a number'),
    doraIndicators: parseNumberArray(record['doraIndicators'], 'kyoku.doraIndicators'),
    phase: parseStringFromSetOrThrow(
      record['phase'],
      KYOKU_TURN_PHASE_VALUES,
      `kyoku.phase must be one of: ${[...KYOKU_TURN_PHASE_VALUES].join(', ')}`,
    ) as KyokuTurnPhase,
    turnSeat:
      record['turnSeat'] === null
        ? null
        : parseNumberOrThrow(record['turnSeat'], 'kyoku.turnSeat must be a number or null'),
    wallRemaining: parseNumberOrThrow(
      record['wallRemaining'],
      'kyoku.wallRemaining must be a number',
    ),
    lastDiscard,
    handEnd,
  };
}

function parseHandEndPublicWire(raw: unknown): HandEndPublicWire {
  const record = parseRecordOrThrow(raw, 'handEnd must be an object');
  const kind = parseStringFromSetOrThrow(
    record['kind'],
    HAND_END_KIND_VALUES,
    `handEnd.kind must be one of: ${[...HAND_END_KIND_VALUES].join(', ')}`,
  ) as HandEndKind;
  switch (kind) {
    case HandEndKind.Tsumo:
      return {
        kind,
        winner: parseNumberOrThrow(record['winner'], 'handEnd.winner must be a number'),
        winningTile: parseNumberOrThrow(
          record['winningTile'],
          'handEnd.winningTile must be a number',
        ),
        han: parseNumberOrThrow(record['han'], 'handEnd.han must be a number'),
        fu: parseNumberOrThrow(record['fu'], 'handEnd.fu must be a number'),
        scoreText: parseStringOrThrow(record['scoreText'], 'handEnd.scoreText must be a string'),
        yaku: parseHandEndYakuWire(record['yaku']),
      };
    case HandEndKind.Ron:
      return {
        kind,
        winner: parseNumberOrThrow(record['winner'], 'handEnd.winner must be a number'),
        loser: parseNumberOrThrow(record['loser'], 'handEnd.loser must be a number'),
        winningTile: parseNumberOrThrow(
          record['winningTile'],
          'handEnd.winningTile must be a number',
        ),
        han: parseNumberOrThrow(record['han'], 'handEnd.han must be a number'),
        fu: parseNumberOrThrow(record['fu'], 'handEnd.fu must be a number'),
        scoreText: parseStringOrThrow(record['scoreText'], 'handEnd.scoreText must be a string'),
        yaku: parseHandEndYakuWire(record['yaku']),
      };
    case HandEndKind.Ryuukyoku:
      return { kind };
    default: {
      const _exhaustive: never = kind;
      throw new Error(`handEnd.kind is invalid: ${String(_exhaustive)}`);
    }
  }
}

function parseHandEndYakuWire(raw: unknown): HandEndYakuLineWire[] {
  if (!Array.isArray(raw)) {
    throw new Error('handEnd.yaku must be an array');
  }
  return raw.map((line, lineIndex) => {
    const yakuLine = parseRecordOrThrow(line, `handEnd.yaku[${lineIndex}] must be an object`);
    return {
      name: parseStringOrThrow(yakuLine['name'], `yaku[${lineIndex}].name must be a string`),
      han: parseNumberOrThrow(yakuLine['han'], `yaku[${lineIndex}].han must be a number`),
    };
  });
}

export function parseMatchSnapshotWire(raw: unknown): MatchSnapshotWire {
  const record = parseRecordOrThrow(raw, 'Match snapshot must be an object');
  if (!Array.isArray(record['seats']) || record['seats'].length !== 4) {
    throw new Error('snapshot.seats must be an array of length 4');
  }
  const seats = record['seats'].map((s) => parsePlayerPublicWire(s));
  const legalActionsRaw = record['legalActions'];
  if (!Array.isArray(legalActionsRaw)) {
    throw new Error('snapshot.legalActions must be an array');
  }
  const legalActions: GameActionWire[] = legalActionsRaw.map((a) => parseGameActionWire(a));

  const concealedRaw = record['concealed'];
  const concealed =
    concealedRaw === null || concealedRaw === undefined
      ? null
      : parseNumberArray(concealedRaw, 'snapshot.concealed');

  return {
    rulesetId: parseStringOrThrow(record['rulesetId'], 'snapshot.rulesetId must be a string'),
    revision: parseNumberOrThrow(record['revision'], 'snapshot.revision must be a number'),
    gamePhase: parseMatchGamePhase(record['gamePhase']),
    seats,
    kyoku: parseKyokuPublicWire(record['kyoku'] ?? null),
    selfSeat:
      record['selfSeat'] === null
        ? null
        : parseNumberOrThrow(record['selfSeat'], 'snapshot.selfSeat must be a number or null'),
    concealed,
    legalActions,
  };
}

export function parseMatchSnapshotServerMessageWire(
  record: Record<string, unknown>,
): MatchSnapshotServerMessageWire {
  const wireType = parseStringFromSetOrThrow(
    record['type'],
    createStringSet(ServerMessageType.MatchSnapshot),
    `MatchSnapshotServerMessage expects wire field "type" to be "${ServerMessageType.MatchSnapshot}"`,
  );
  return {
    type: wireType,
    roomId: parseStringOrThrow(record['roomId'], 'Match snapshot field "roomId" must be a string'),
    snapshot: parseMatchSnapshotWire(record['snapshot']),
  };
}
