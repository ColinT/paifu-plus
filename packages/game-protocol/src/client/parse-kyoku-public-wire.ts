import { KYOKU_TURN_PHASE_VALUES, KyokuTurnPhase } from '../kyoku-turn-phase.js';
import type { KyokuPublicWire } from '../message-types.js';
import { parseHandEndPublicWire } from '../parse-hand-end-public-wire.js';
import { parseNumberOrThrow, parseRecordOrThrow, parseStringFromSetOrThrow } from '@paifu/parse';
import { parseNumberArrayWire } from './parse-number-array-wire.js';

export function parseKyokuPublicWire(raw: unknown): KyokuPublicWire | null {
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
    doraIndicators: parseNumberArrayWire(record['doraIndicators'], 'kyoku.doraIndicators'),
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
