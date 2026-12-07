import { KyokuTurnPhase } from '@paifu/game-protocol';
import type { ChiitoitsuModeId } from './scoring/chiitoitsu.js';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';
import type { SeatIndex } from './seat.js';
import type { PlayerState } from './player-state.js';
import type { HandEndSummary } from './hand-end-summary.js';

export type ExhaustiveDrawProgress = {
  readonly orderStartSeat: SeatIndex;
  readonly declarations: [boolean | null, boolean | null, boolean | null, boolean | null];
};

export interface KyokuState {
  readonly tileCatalog: TileCatalog;
  readonly chiitoitsuMode: ChiitoitsuModeId;
  /** Absolute round index: 0=E1, 1=E2, … 4=S1, … */
  round: number;
  honba: number;
  riichiSticks: number;
  dealerSeat: SeatIndex;
  players: [PlayerState, PlayerState, PlayerState, PlayerState];
  wall: TileId[];
  deadWall: TileId[];
  doraIndicators: TileId[];
  uraIndicators: TileId[];
  turnSeat: SeatIndex | null;
  phase: KyokuTurnPhase;
  lastDiscard: { tile: TileId; seat: SeatIndex } | null;
  /** Seats that passed on the current claim window (reset after resolution). */
  claimPasses: Set<SeatIndex>;
  /** Non-pass responses on the current claim window (ron / open meld), before resolution. */
  claimWindowCalls: Map<SeatIndex, import('./wire-game-action.js').TileGameAction>;
  pendingClaims: SeatIndex[];
  handEnd: HandEndSummary | null;
  /** Set when `phase` is `exhaustive_draw` until the hand ends. */
  exhaustiveDraw: ExhaustiveDrawProgress | null;
}

export function roundWindSeat(round: number): SeatIndex {
  return (round % 4) as SeatIndex;
}
