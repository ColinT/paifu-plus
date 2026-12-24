import { getTileFaceAssetBasename, type TileId } from '@paifu/tiles';

/** Tile body under the face art (matches `claim-tile-face` in `table-page.component.scss`). */
export const CLAIM_TILE_BODY_BACKGROUND_IMAGE = 'url(/tiles/front.svg)';

export function getClaimTileFaceBackgroundImageForTileId(tileId: TileId): string {
  return `url(/tiles/${getTileFaceAssetBasename(tileId)}.svg), ${CLAIM_TILE_BODY_BACKGROUND_IMAGE}`;
}

export function getClaimTileFaceBackgroundImageForMeldPreviewTile(tile: {
  readonly tileId: TileId;
  readonly isConcealedFromOtherPlayers: boolean;
}): string {
  if (tile.isConcealedFromOtherPlayers) {
    return CLAIM_TILE_BODY_BACKGROUND_IMAGE;
  }
  return getClaimTileFaceBackgroundImageForTileId(tile.tileId);
}
