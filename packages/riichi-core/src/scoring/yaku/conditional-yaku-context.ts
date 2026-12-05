import type { KyokuState } from '../../kyoku-state.js';
import type { SeatIndex } from '../../seat.js';
import type { TileId } from '../../tile-definition.js';
import type { WinContext } from '../types.js';
import type { YakuCheckContext } from './context.js';

type WinMatchBase = {
  readonly kyoku: KyokuState;
  readonly winner: SeatIndex;
  readonly winningTile: TileId;
};

/** Kyoku snapshot at tsumo agari. */
export type WinMatchTsumo = WinMatchBase & { readonly kind: 'tsumo' };

/** Kyoku snapshot at ron agari. */
export type WinMatchRon = WinMatchBase & {
  readonly kind: 'ron';
  readonly loser: SeatIndex;
};

export type WinMatchContext = WinMatchTsumo | WinMatchRon;

export function buildWinMatchContext(
  kyoku: KyokuState,
  winner: SeatIndex,
  winningTile: TileId,
  agari: { readonly kind: 'tsumo' } | { readonly kind: 'ron'; readonly loser: SeatIndex },
): WinMatchContext {
  const base = { kyoku, winner, winningTile };
  return agari.kind === 'tsumo'
    ? { kind: 'tsumo', ...base }
    : { kind: 'ron', ...base, loser: agari.loser };
}

export interface ConditionalYakuContext {
  readonly match: WinMatchContext | null;
  readonly winContext: WinContext;
  readonly yakuCheckContext: YakuCheckContext;
}

export function buildConditionalYakuContext(
  yakuCheckContext: YakuCheckContext,
  match: WinMatchContext | null,
): ConditionalYakuContext {
  return { match, winContext: yakuCheckContext.win, yakuCheckContext };
}
