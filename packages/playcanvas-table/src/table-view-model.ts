import type { OriginalSeat, TileId } from '@paifu/game-protocol';

export type TableHandTile = {
  readonly tileId: TileId;
  readonly displayLabel: string;
  readonly isDiscardable: boolean;
};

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
  readonly handTiles: readonly TableHandTile[];
  readonly seats: readonly TableSeatView[];
};
