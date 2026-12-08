import type { OriginalSeat, TileId } from '@paifu/game-protocol';
import { HandTileSlotKind } from './hand-tile-slot-kind.js';

export type TableHandTile = {
  readonly tileId: TileId;
  readonly displayLabel: string;
  readonly isDiscardable: boolean;
  readonly slotKind: HandTileSlotKind;
};

export { HandTileSlotKind };

export type TableDiscardPondTile = {
  readonly tileId: TileId;
  readonly displayLabel: string;
  readonly isTsumogiri: boolean;
};

export type TableSeatView = {
  readonly originalSeat: OriginalSeat;
  readonly displayName: string;
  readonly score: number;
  readonly isOccupied: boolean;
  readonly discards: readonly TableDiscardPondTile[];
};

/** Host-neutral snapshot for the 3D table (no Angular / WebSocket types). */
export type TableViewModel = {
  readonly revision: number;
  readonly phaseLabel: string;
  readonly selfOriginalSeat: OriginalSeat | null;
  /** Ruleset baseline full-hand concealed count (not an upper bound after kan or kita). */
  readonly normalHandSize: number;
  readonly handTiles: readonly TableHandTile[];
  readonly seats: readonly TableSeatView[];
};
