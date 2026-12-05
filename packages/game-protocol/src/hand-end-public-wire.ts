import type { HandEndKind } from './hand-end-kind.js';

export type HandEndYakuLineWire = {
  readonly name: string;
  readonly han: number;
};

export type HandEndWinPublicWire = {
  readonly han: number;
  readonly fu: number;
  readonly scoreText: string;
  readonly yaku: readonly HandEndYakuLineWire[];
};

export type HandEndPublicWire =
  | ({
      readonly kind: HandEndKind.Tsumo;
      readonly winner: number;
      readonly winningTile: number;
    } & HandEndWinPublicWire)
  | ({
      readonly kind: HandEndKind.Ron;
      readonly winner: number;
      readonly loser: number;
      readonly winningTile: number;
    } & HandEndWinPublicWire)
  | { readonly kind: HandEndKind.Ryuukyoku };
