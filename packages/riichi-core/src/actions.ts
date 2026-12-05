import { DiscardSource, GameActionKind } from '@paifu/game-protocol';
import type { TileCode } from './tiles.js';
import type { SeatIndex } from './seat.js';

export type PlayerAction =
  | {
      readonly kind: GameActionKind.Discard;
      readonly tile: TileCode;
      readonly source: DiscardSource;
    }
  | {
      readonly kind: GameActionKind.Riichi;
      readonly tile: TileCode;
      readonly source: DiscardSource;
    }
  | { readonly kind: GameActionKind.Tsumo }
  | { readonly kind: GameActionKind.Ron }
  | { readonly kind: GameActionKind.Pass }
  | { readonly kind: GameActionKind.Pon }
  | { readonly kind: GameActionKind.Chi; readonly tiles: readonly [TileCode, TileCode] }
  | { readonly kind: GameActionKind.Ankan; readonly tile: TileCode }
  | { readonly kind: GameActionKind.Daiminkan }
  | { readonly kind: GameActionKind.Kakan; readonly tile: TileCode };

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
