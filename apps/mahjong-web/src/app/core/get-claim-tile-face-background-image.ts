import type { TileId } from '@paifu/tiles';
import { getMahjongWebTileFaceSvgPath } from './get-mahjong-web-tile-face-svg-path.js';
import { MahjongWebTileAssetPath } from './mahjong-web-tile-asset-path.js';

export function getClaimTileBodyBackgroundImage(): string {
  return `url(${MahjongWebTileAssetPath.TileFrontBody})`;
}

export function getClaimTileFaceBackgroundImageForTileId(tileId: TileId): string {
  return `url(${getMahjongWebTileFaceSvgPath(tileId)}), ${getClaimTileBodyBackgroundImage()}`;
}

export function getClaimTileFaceBackgroundImageForMeldPreviewTile(tile: {
  readonly tileId: TileId;
  readonly isConcealedFromOtherPlayers: boolean;
}): string {
  if (tile.isConcealedFromOtherPlayers) {
    return getClaimTileBodyBackgroundImage();
  }
  return getClaimTileFaceBackgroundImageForTileId(tile.tileId);
}
