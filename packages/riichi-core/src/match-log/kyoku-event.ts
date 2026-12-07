import type { PlayerAction } from '../actions.js';
import type { TileId } from '../tile-definition.js';
import type { OriginalSeat } from '../seats/original-seat.js';
import type { KyokuSeat } from '../seats/kyoku-seat.js';
import { AbortiveDrawKind, KyokuEventKind } from './kyoku-event-kind.js';

export type DealKyokuEvent = {
  readonly kind: KyokuEventKind.Deal;
  readonly dealerOriginalSeat: OriginalSeat;
  readonly seatMap: Readonly<Record<OriginalSeat, KyokuSeat>>;
  readonly roundIndex: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly concealed: Readonly<Partial<Record<OriginalSeat, readonly TileId[]>>>;
  /** Full shuffled wall (live + dead) after initial deal extraction. */
  readonly wall: readonly TileId[];
  readonly deadWall: readonly TileId[];
  readonly doraIndicators: readonly TileId[];
  readonly uraIndicators: readonly TileId[];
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
  readonly tile: TileId;
};

export type UraRevealedKyokuEvent = {
  readonly kind: KyokuEventKind.UraRevealed;
  readonly tile: TileId;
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
  for (let index = log.length - 1; index >= 0; index -= 1) {
    const event = log[index]!;
    if (event.kind === KyokuEventKind.Deal) return event;
  }
  return null;
}
