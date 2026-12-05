import type { KyokuState } from '../../kyoku-state.js';
import type { SeatIndex } from '../../seat.js';
import type { TileId } from '../../tile-definition.js';
import type { WinContext } from '../types.js';
import type { YakuCheckContext } from './context.js';

/** Kyoku snapshot at the moment of agari (for situational yaku rules). */
export interface WinMatchContext {
  readonly kyoku: KyokuState;
  readonly winner: SeatIndex;
  readonly loser: SeatIndex | null;
  readonly winningTile: TileId;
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
