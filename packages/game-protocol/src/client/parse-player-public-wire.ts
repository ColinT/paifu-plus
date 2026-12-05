import { MeldKind } from '../meld-kind.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  parseStringOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { parseNumberArrayWire } from './parse-number-array-wire.js';

export type PlayerPublicWire = {
  readonly seat: number;
  readonly playerId: string;
  readonly displayName: string;
  readonly score: number;
  readonly riichi: boolean;
  readonly melds: readonly {
    readonly kind: MeldKind;
    readonly tiles: readonly number[];
    readonly fromSeat?: number;
  }[];
  readonly discards: readonly { readonly tile: number; readonly tsumogiri: boolean }[];
  readonly concealedCount: number;
};

export function parsePlayerPublicWire(raw: unknown): PlayerPublicWire {
  const record = parseRecordOrThrow(raw, 'player seat must be an object');
  return {
    seat: parseNumberOrThrow(record['seat'], 'player.seat must be a number'),
    playerId: parseStringOrThrow(record['playerId'], 'player.playerId must be a string'),
    displayName: parseStringOrThrow(record['displayName'], 'player.displayName must be a string'),
    score: parseNumberOrThrow(record['score'], 'player.score must be a number'),
    riichi: record['riichi'] === true,
    melds: parseMeldsWire(record['melds']),
    discards: parseDiscardPondWire(record['discards']),
    concealedCount: parseNumberOrThrow(
      record['concealedCount'],
      'player.concealedCount must be a number',
    ),
  };
}

function parseDiscardPondWire(raw: unknown): PlayerPublicWire['discards'] {
  if (!Array.isArray(raw)) throw new Error('player.discards must be an array');
  return raw.map((entry, index) => {
    const discardRecord = parseRecordOrThrow(entry, `player.discards[${index}] must be an object`);
    return {
      tile: parseNumberOrThrow(discardRecord['tile'], `discards[${index}].tile must be a number`),
      tsumogiri: discardRecord['tsumogiri'] === true,
    };
  });
}

function parseMeldsWire(raw: unknown): PlayerPublicWire['melds'] {
  if (!Array.isArray(raw)) throw new Error('player.melds must be an array');
  return raw.map((entry, index) => {
    const meldRecord = parseRecordOrThrow(entry, `player.melds[${index}] must be an object`);
    return {
      kind: parseStringFromEnumOrThrow(
        meldRecord['kind'],
        MeldKind,
        `melds[${index}].kind must be one of: ${stringEnumAllowedList(MeldKind)}`,
      ),
      tiles: parseNumberArrayWire(meldRecord['tiles'], `melds[${index}].tiles`),
      fromSeat:
        meldRecord['fromSeat'] === undefined
          ? undefined
          : parseNumberOrThrow(meldRecord['fromSeat'], `melds[${index}].fromSeat must be a number`),
    };
  });
}
