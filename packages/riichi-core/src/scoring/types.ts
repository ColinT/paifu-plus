import type { HandEndYakuLine, MeldKind, Wind } from '@paifu/game-protocol';
import type { KyokuState } from '../kyoku-state.js';
import type { SeatIndex } from '../seat.js';
import type { WinMatchContext } from './yaku/conditional-yaku-context.js';
import type { TileCatalog } from '../tile-catalog.js';
import type { TileId } from '../tile-definition.js';
import type { ScoringTile } from './scoring-tile.js';
import { SetKind } from './set-kind.js';

/** A finalized set within a winning hand. */
export interface FullSet {
  kind: SetKind;
  anchor: ScoringTile;
  open: boolean;
  kanClosed?: boolean;
}

/**
 * Hand + table slice at agari for yaku/fu helpers. Built by the ruleset from {@link AgariScoreRequest}.
 * Includes {@link kyoku} so preset logic reads the full in-hand record (dora, modes, etc.).
 */
export interface AgariHandView {
  readonly kyoku: KyokuState;
  readonly winner: SeatIndex;
  readonly tileCatalog: TileCatalog;
  concealed: TileId[];
  melds: { type: MeldKind; tiles: TileId[] }[];
  winningTile: TileId;
  isTsumo: boolean;
  seatWind: Wind;
  roundWind: Wind;
  riichi?: boolean;
  doubleRiichi?: boolean;
  ippatsu?: boolean;
  haitei?: boolean;
  houtei?: boolean;
  rinshan?: boolean;
  chankan?: boolean;
  match?: WinMatchContext;
}

export type YakuLine = HandEndYakuLine;

export interface ScoreResult {
  valid: boolean;
  yaku: YakuLine[];
  yakuman: number;
  han: number;
  fu: number;
  base: number;
  limitName: string | null;
  text: string;
}
