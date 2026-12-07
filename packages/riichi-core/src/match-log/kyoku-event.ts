import type { PlayerAction } from '../actions.js';
import type { TileId } from '../tile-definition.js';
import type { OriginalSeat } from '../seats/original-seat.js';
import type { KyokuSeat } from '../seats/kyoku-seat.js';

export type DealKyokuEvent = {
  readonly kind: 'deal';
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
  readonly kind: 'playerAction';
  readonly seat: OriginalSeat;
  readonly action: PlayerAction;
};

export type HandEndKyokuEvent = {
  readonly kind: 'handEnd';
};

export type DoraRevealedKyokuEvent = {
  readonly kind: 'doraRevealed';
  readonly tile: TileId;
};

export type UraRevealedKyokuEvent = {
  readonly kind: 'uraRevealed';
  readonly tile: TileId;
};

export type AbortiveDrawKyokuEvent = {
  readonly kind: 'abortiveDraw';
  readonly abortiveKind: 'kyuushu' | 'suufonrenda' | 'fourKans' | 'suuchariichi';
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
  return event.kind === 'deal';
}

export function latestDealEvent(log: readonly KyokuEvent[]): DealKyokuEvent | null {
  for (let index = log.length - 1; index >= 0; index -= 1) {
    const event = log[index]!;
    if (event.kind === 'deal') return event;
  }
  return null;
}
