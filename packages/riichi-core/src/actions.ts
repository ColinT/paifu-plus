import type { TileCode } from './tiles.js';
import type { SeatIndex } from './seat.js';
import type { MeldKind } from './meld.js';

export type PlayerAction =
  | { readonly kind: 'discard'; readonly tile: TileCode }
  | { readonly kind: 'riichi'; readonly tile: TileCode }
  | { readonly kind: 'tsumo' }
  | { readonly kind: 'ron' }
  | { readonly kind: 'pass' }
  | { readonly kind: 'pon' }
  | { readonly kind: 'chi'; readonly tiles: readonly [TileCode, TileCode] }
  | { readonly kind: 'ankan'; readonly tile: TileCode }
  | { readonly kind: 'daiminkan' }
  | { readonly kind: 'kakan'; readonly tile: TileCode };

export type LegalAction = PlayerAction;

export interface ActionResult {
  readonly ok: boolean;
  readonly error?: string;
}

export interface HandEndSummary {
  readonly kind: 'tsumo' | 'ron' | 'ryuukyoku';
  readonly winner?: SeatIndex;
  readonly loser?: SeatIndex;
  readonly winningTile?: TileCode;
  readonly scoreDeltas: readonly [number, number, number, number];
  readonly han?: number;
  readonly fu?: number;
  readonly scoreText?: string;
  readonly yaku?: readonly { readonly name: string; readonly han: number }[];
}
