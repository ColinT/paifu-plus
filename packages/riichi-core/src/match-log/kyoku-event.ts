import { getLastMatchingArrayElement } from '@paifu/array';
import type { PlayerAction } from '../actions.js';
import type { TileId } from '@paifu/tiles';
import type { OriginalSeat } from '../seats/original-seat.js';
import type { KyokuSeat } from '../seats/kyoku-seat.js';
import { AbortiveDrawKind, KyokuEventKind } from './kyoku-event-kind.js';
import type { DiceRoll } from '../dice-roll.js';
import type { DeadWallSlotPhysicalPosition } from '../dead-wall-slot-layout.js';
import type { WallBreak } from '../wall-break.js';

export type DealKyokuEvent = {
  readonly kind: KyokuEventKind.Deal;
  readonly dealerOriginalSeat: OriginalSeat;
  readonly seatMap: Readonly<Record<OriginalSeat, KyokuSeat>>;
  readonly roundIndex: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly diceRoll: DiceRoll;
  readonly wallBreak: WallBreak;
  readonly concealed: Readonly<Partial<Record<OriginalSeat, readonly TileId[]>>>;
  /** Full shuffled wall (live + dead), rotated to start at the break, after initial deal extraction. */
  readonly wallTileIds: readonly TileId[];
  readonly deadWallTileIds: readonly TileId[];
  readonly riichiDeadWallSlotLayout: readonly DeadWallSlotPhysicalPosition[];
  readonly doraIndicatorTileIds: readonly TileId[];
  readonly uraIndicatorTileIds: readonly TileId[];
  readonly seed: string;
};

export type PlayerActionKyokuEvent = {
  readonly kind: KyokuEventKind.PlayerAction;
  readonly seat: OriginalSeat;
  readonly action: PlayerAction;
};

export type HandEndKyokuEvent = {
  readonly kind: KyokuEventKind.HandEnd;
};

export type DoraRevealedKyokuEvent = {
  readonly kind: KyokuEventKind.DoraRevealed;
  readonly tileId: TileId;
};

export type UraRevealedKyokuEvent = {
  readonly kind: KyokuEventKind.UraRevealed;
  readonly tileId: TileId;
};

export type AbortiveDrawKyokuEvent = {
  readonly kind: KyokuEventKind.AbortiveDraw;
  readonly abortiveKind: AbortiveDrawKind;
  readonly seat?: OriginalSeat;
};

export type KyokuEvent =
  | DealKyokuEvent
  | PlayerActionKyokuEvent
  | HandEndKyokuEvent
  | DoraRevealedKyokuEvent
  | UraRevealedKyokuEvent
  | AbortiveDrawKyokuEvent;

export function isDealEvent(event: KyokuEvent): event is DealKyokuEvent {
  return event.kind === KyokuEventKind.Deal;
}

export function latestDealEvent(log: readonly KyokuEvent[]): DealKyokuEvent | null {
  const deal = getLastMatchingArrayElement(log, isDealEvent);
  return deal ?? null;
}
