import type { TileId } from '@paifu/tiles';

/** How the tile sits in the winning hand — not the same as menzen (ron/tsumo are still 門前). */
export enum HandTileExposure {
  /** Tile in an open meld (副露). */
  Open = 'open',
  /** Concealed tile that is not the winning tile. */
  Closed = 'closed',
  /** Winning tile called on a discard (still concealed for menzen). */
  Ron = 'ron',
  /** Winning self-draw tile. */
  Tsumo = 'tsumo',
}

export type ConcealedHandTile = {
  readonly exposure: HandTileExposure.Closed | HandTileExposure.Ron | HandTileExposure.Tsumo;
  readonly tileId: TileId;
};

export type OpenHandTile = {
  readonly exposure: HandTileExposure.Open;
  readonly tileId: TileId;
  /** Index into the winner's open melds in claim order (0 = first meld). */
  readonly meldIndex: number;
};

export type HandTile = ConcealedHandTile | OpenHandTile;

export type AgariHandInterpretation = {
  readonly tiles: readonly HandTile[];
};

export type AgariHandPair = {
  /** Canonical agari tile id for this pair (red fives fold into plain five). */
  readonly tileId: TileId;
};

export function isOpenHandTileExposure(exposure: HandTileExposure): boolean {
  return exposure === HandTileExposure.Open;
}
