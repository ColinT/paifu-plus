import { KyokuTurnPhase } from '../kyoku-turn-phase.js';
import type { HandEndPublicWire } from '../parse-hand-end-public-wire.js';
import { parseHandEndPublicWire } from '../parse-hand-end-public-wire.js';
import {
  parseNumberOrThrow,
  parseRecordOrThrow,
  parseStringFromEnumOrThrow,
  stringEnumAllowedList,
} from '@paifu/parse';
import { parseNumberArrayWire } from './parse-number-array-wire.js';

export type KyokuPublicWire = {
  readonly round: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly dealerSeat: number;
  readonly doraIndicators: readonly number[];
  readonly phase: KyokuTurnPhase;
  readonly turnSeat: number | null;
  readonly wallRemaining: number;
  readonly lastDiscard: { readonly tile: number; readonly seat: number } | null;
  readonly handEnd: HandEndPublicWire | null;
};

export function parseKyokuPublicWire(raw: unknown): KyokuPublicWire {
  const record = parseRecordOrThrow(raw, 'snapshot.kyoku must be an object');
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
    doraIndicators: parseNumberArrayWire(record['doraIndicators'], 'kyoku.doraIndicators'),
    phase: parseStringFromEnumOrThrow(
      record['phase'],
      KyokuTurnPhase,
      `kyoku.phase must be one of: ${stringEnumAllowedList(KyokuTurnPhase)}`,
    ),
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
