import type { HandEndYakuLine, MeldKind, Wind } from '@paifu/game-protocol';
import type { WinMatchContext } from './yaku/conditional-yaku-context.js';
import type { YakuScoringPolicy } from './yaku-scoring-policy.js';
import type { ScoringTile } from './scoring-tile.js';

export type { Yaku } from '@paifu/game-protocol';
export type { YakuScoringPolicy } from './yaku-scoring-policy.js';
export type { Wind } from '@paifu/game-protocol';
import type { DoraSchemeId } from '../dora.js';
import type { TileCatalog } from '../tile-catalog.js';
import type { TileId } from '../tile-definition.js';
import type { ChiitoitsuModeId } from './chiitoitsu.js';
import { SetKind } from './set-kind.js';
import { WaitType } from './wait-type.js';

export { SetKind } from './set-kind.js';
export { WaitType } from './wait-type.js';

/** A finalized set within a winning hand. */
export interface FullSet {
  kind: SetKind;
  anchor: ScoringTile;
  open: boolean; // came from a call / completed by ron (for sanankou)
  kanClosed?: boolean; // ankan
}

export interface Rules {
  aka?: number; // number of red fives in the wall (0 = none)
  kuitan?: boolean; // open tanyao allowed (default true)
  kiriageMangan?: boolean;
  doubleWindPairFu?: boolean; // 4 fu for a round==seat wind pair (default true)
  /** Seven pairs shape check; default {@link ChiitoitsuMode.Standard}. */
  chiitoitsuMode?: ChiitoitsuModeId;
}

export interface WinContext {
  readonly tileCatalog: TileCatalog;
  readonly doraScheme: DoraSchemeId;
  /** Concealed tiles held at the win, EXCLUDING the winning tile. */
  concealed: TileId[];
  /** Declared melds (chi/pon/kan). */
  melds: { type: MeldKind; tiles: TileId[] }[];
  winningTile: TileId;
  isTsumo: boolean;
  seatWind: Wind;
  roundWind: Wind;
  doraIndicators: TileId[];
  uraIndicators: TileId[];
  riichi?: boolean;
  doubleRiichi?: boolean;
  ippatsu?: boolean;
  haitei?: boolean;
  houtei?: boolean;
  rinshan?: boolean;
  chankan?: boolean;
  /** Full kyoku at agari; set when scoring from the engine (conditional yaku checkers). */
  match?: WinMatchContext;
  rules: Rules;
  yakuScoring: YakuScoringPolicy;
}

export type YakuLine = HandEndYakuLine;

export interface ScoreResult {
  valid: boolean; // has at least one yaku (or yakuman)
  yaku: YakuLine[];
  yakuman: number;
  han: number; // total han (incl. dora), 0 for yakuman
  fu: number;
  base: number; // base points `a` (payments are multiples of this)
  limitName: string | null;
  /** English payment summary for UI (until i18n). */
  text: string;
}
