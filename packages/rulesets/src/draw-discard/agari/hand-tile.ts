import type { TileId } from '@paifu/tiles';

export enum HandTileExposure {
  Open = 'open',
  Closed = 'closed',
}

export type ClosedHandTile = {
  readonly exposure: HandTileExposure.Closed;
  readonly tileId: TileId;
};

export type OpenHandTile = {
  readonly exposure: HandTileExposure.Open;
  readonly tileId: TileId;
  /** Index into the winner's open melds in claim order (0 = first meld). */
  readonly meldIndex: number;
};

export type HandTile = ClosedHandTile | OpenHandTile;

export type AgariHandInterpretation = {
  readonly tiles: readonly HandTile[];
};

export type AgariHandPair = {
  /** Canonical agari tile id for this pair (red fives fold into plain five). */
  readonly tileId: TileId;
};
