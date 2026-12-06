import type { HandEndYakuLine, MeldKind, Wind } from '@paifu/game-protocol';
import type { KyokuState } from '../kyoku-state.js';
import type { OriginalSeat } from '../seats/original-seat.js';
import type { KyokuSeat } from '../seats/kyoku-seat.js';
import type { SeatIndex } from '../seat.js';
import type { WinMatchContext } from './yaku/conditional-yaku-context.js';
import type { TileCatalog } from '../tile-catalog.js';
import type { TileId } from '../tile-definition.js';
import type { ScoringTile } from './scoring-tile.js';
import type { ScoreLimitKind } from './score-limit-kind.js';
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

/** Han/fu/yaku composition from {@link WinScoringPolicy.scoreWin} (not point ledger). */
export interface AgariComposition {
  valid: boolean;
  yaku: YakuLine[];
  yakuman: number;
  han: number;
  fu: number;
  base: number;
  limitKind: ScoreLimitKind | null;
  text: string;
}

/** @deprecated Use {@link AgariComposition} for yaku/fu pipeline. */
export type LegacyScoreResult = AgariComposition;

export interface AgariOutcome {
  readonly winnerOriginalSeat: OriginalSeat;
  readonly kyokuSeat: KyokuSeat;
  readonly isTsumo: boolean;
  readonly losingOriginalSeat: OriginalSeat | null;
  readonly winningTile: TileId;
  readonly han: number;
  readonly fu: number;
  readonly yaku: readonly YakuLine[];
  readonly text: string;
  readonly base: number;
}

export type WinsByKyokuSeat = Readonly<Partial<Record<KyokuSeat, AgariOutcome>>>;

export type HandScoreKind = 'agari' | 'exhaustiveDraw' | 'abortiveDraw';

/** Ruleset settlement blob (points + multi-winner metadata). */
export interface ScoreResult {
  readonly valid: boolean;
  readonly kind: HandScoreKind;
  readonly winsByKyokuSeat: WinsByKyokuSeat;
  readonly limitKind: ScoreLimitKind | null;
  readonly deltasByOriginalSeat: ReadonlyMap<OriginalSeat, number>;
  readonly scoreText: string;
}
