import { KyokuTurnPhase } from '@paifu/game-protocol';
import type { ChiitoitsuModeId } from './chiitoitsu-mode.js';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-id.js';
import type { KyokuPlayers } from './kyoku-players.js';
import { ORIGINAL_SEATS_COMPASS_ORDER, type OriginalSeat } from './seats/original-seat.js';
import type { HandEndSummary } from './hand-end-summary.js';
import type { GameAction } from '@paifu/game-protocol';

export type ExhaustiveDrawProgress = {
  readonly orderStartOriginalSeat: OriginalSeat;
  readonly declarations: Readonly<Record<OriginalSeat, boolean | null>>;
};

export interface KyokuState {
  readonly tileCatalog: TileCatalog;
  readonly chiitoitsuMode: ChiitoitsuModeId;
  /** Absolute round index: 0=E1, 1=E2, … 4=S1, … */
  round: number;
  honba: number;
  riichiSticks: number;
  dealerOriginalSeat: OriginalSeat;
  players: KyokuPlayers;
  wall: TileId[];
  deadWall: TileId[];
  doraIndicators: TileId[];
  uraIndicators: TileId[];
  turnOriginalSeat: OriginalSeat | null;
  phase: KyokuTurnPhase;
  lastDiscard: { tile: TileId; seat: OriginalSeat } | null;
  /** Seats that passed on the current claim window (reset after resolution). */
  claimPasses: Set<OriginalSeat>;
  /** Non-pass responses on the current claim window (ron / open meld), before resolution. */
  claimWindowCalls: Map<OriginalSeat, GameAction>;
  pendingClaims: OriginalSeat[];
  handEnd: HandEndSummary | null;
  /** Set when `phase` is `exhaustive_draw` until the hand ends. */
  exhaustiveDraw: ExhaustiveDrawProgress | null;
}

export function roundWindSeat(round: number): OriginalSeat {
  return ORIGINAL_SEATS_COMPASS_ORDER[round % ORIGINAL_SEATS_COMPASS_ORDER.length]!;
}
