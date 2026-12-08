import type { OriginalSeat, TileId } from '@paifu/game-protocol';
import { HandTileSlotKind } from './hand-tile-slot-kind.js';

export type TableHandTile = {
  readonly tileId: TileId;
  readonly displayLabel: string;
  readonly isDiscardable: boolean;
  readonly slotKind: HandTileSlotKind;
};

export { HandTileSlotKind };

export type TableSeatView = {
  readonly originalSeat: OriginalSeat;
  readonly displayName: string;
  readonly score: number;
  readonly isOccupied: boolean;
};

/** Host-neutral snapshot for the 3D table (no Angular / WebSocket types). */
export type TableViewModel = {
  readonly revision: number;
  readonly phaseLabel: string;
  readonly selfOriginalSeat: OriginalSeat | null;
  /** Ruleset maximum concealed tiles at full hand (includes the tsumo / draw slot). */
  readonly maxConcealedHandTiles: number;
  readonly handTiles: readonly TableHandTile[];
  readonly seats: readonly TableSeatView[];
};
