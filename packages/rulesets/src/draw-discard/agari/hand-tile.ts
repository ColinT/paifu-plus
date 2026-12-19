import type { TileId } from '@paifu/tiles';

/**
 * Per-tile placement in the winning hand. Consumers use different subsets:
 *
 * - **門前 (menzen):** only {@link HandTileExposure.Open} meld tiles break menzen.
 * - **Fu / ankou / sanankou / suuankou:** {@link HandTileExposure.Ron} and {@link HandTileExposure.Open}
 *   count as open; {@link HandTileExposure.Closed} and {@link HandTileExposure.Tsumo} as concealed.
 */
export enum HandTileExposure {
  /** Tile in an open meld (副露). */
  Open = 'open',
  /** Concealed tile that is not the winning tile. */
  Closed = 'closed',
  /** Winning tile called on a discard (open for fu and ankou yaku; hand may still be 門前). */
  Ron = 'ron',
  /** Winning self-draw tile (concealed for fu and ankou). */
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

export function isOpenMeldHandTileExposure(exposure: HandTileExposure): boolean {
  return exposure === HandTileExposure.Open;
}

/** No 副露 — e.g. kokushi musou, riichi menzen gate. */
export function isMenzenHandTile(handTile: HandTile): boolean {
  return !isOpenMeldHandTileExposure(handTile.exposure);
}

/** Concealed for triplet fu and ankou-class yaku (sanankou, suuankou, …). Ron counts as open. */
export function isConcealedHandTileForFuAndAnkou(handTile: HandTile): boolean {
  switch (handTile.exposure) {
    case HandTileExposure.Closed:
    case HandTileExposure.Tsumo:
      return true;
    case HandTileExposure.Ron:
    case HandTileExposure.Open:
      return false;
  }
}
