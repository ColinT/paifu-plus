import { type MeldPublic, parseMeldPublicArray } from './meld-public.js';
import { parseNumberOrThrow, parseRecordOrThrow, parseStringOrThrow } from '@paifu/parse';

export type PlayerPublic = {
  readonly seat: number;
  readonly playerId: string;
  readonly displayName: string;
  readonly score: number;
  readonly riichi: boolean;
  readonly melds: readonly MeldPublic[];
  readonly discards: readonly { readonly tile: number; readonly tsumogiri: boolean }[];
  readonly concealedCount: number;
};

export function parsePlayerPublic(raw: unknown): PlayerPublic {
  const record = parseRecordOrThrow(raw, 'player seat must be an object');
  return {
    seat: parseNumberOrThrow(record['seat'], 'player.seat must be a number'),
    playerId: parseStringOrThrow(record['playerId'], 'player.playerId must be a string'),
    displayName: parseStringOrThrow(record['displayName'], 'player.displayName must be a string'),
    score: parseNumberOrThrow(record['score'], 'player.score must be a number'),
    riichi: record['riichi'] === true,
    melds: parseMeldPublicArray(record['melds'], 'player.melds'),
    discards: parseDiscardPond(record['discards']),
    concealedCount: parseNumberOrThrow(
      record['concealedCount'],
      'player.concealedCount must be a number',
    ),
  };
}

function parseDiscardPond(raw: unknown): PlayerPublic['discards'] {
  if (!Array.isArray(raw)) throw new Error('player.discards must be an array');
  return raw.map((entry, index) => {
    const discardRecord = parseRecordOrThrow(entry, `player.discards[${index}] must be an object`);
    return {
      tile: parseNumberOrThrow(discardRecord['tile'], `discards[${index}].tile must be a number`),
      tsumogiri: discardRecord['tsumogiri'] === true,
    };
  });
}
