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
  | { readonly kind: GameActionKind.Kakan; readonly tile: TileCode }
  | { readonly kind: GameActionKind.DeclareTenpai }
  | { readonly kind: GameActionKind.DeclareNoten };

export type LegalAction = PlayerAction;

export interface ActionResult {
  readonly ok: boolean;
  readonly error?: string;
}

export type { HandEndSummary, HandEndWinScoring, HandEndYakuLine } from './hand-end-summary.js';
export { handEndSummaryToPublic } from './hand-end-summary.js';
