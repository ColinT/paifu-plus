import { KyokuTurnPhase } from '@paifu/game-protocol';
import type { TileCode } from './tiles.js';
import type { SeatIndex } from './seat.js';
import type { PlayerState } from './player-state.js';
import type { HandEndSummary } from './actions.js';

export { KyokuTurnPhase as TurnPhase } from '@paifu/game-protocol';

export type ExhaustiveDrawProgress = {
  readonly orderStartSeat: SeatIndex;
  readonly declarations: [boolean | null, boolean | null, boolean | null, boolean | null];
};

export interface KyokuState {
  /** Absolute round index: 0=E1, 1=E2, … 4=S1, … */
  round: number;
  honba: number;
  riichiSticks: number;
  dealerSeat: SeatIndex;
  players: [PlayerState, PlayerState, PlayerState, PlayerState];
  wall: TileCode[];
  deadWall: TileCode[];
  doraIndicators: TileCode[];
  uraIndicators: TileCode[];
  turnSeat: SeatIndex | null;
  phase: KyokuTurnPhase;
  lastDiscard: { tile: TileCode; seat: SeatIndex } | null;
  /** Seats that passed on the current claim window (reset after resolution). */
  claimPasses: Set<SeatIndex>;
  pendingClaims: SeatIndex[];
  handEnd: HandEndSummary | null;
  /** Set when `phase` is `exhaustive_draw` until the hand ends. */
  exhaustiveDraw: ExhaustiveDrawProgress | null;
}

export function roundWindSeat(round: number): SeatIndex {
  return (round % 4) as SeatIndex;
}
