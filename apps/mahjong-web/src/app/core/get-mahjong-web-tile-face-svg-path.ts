import { getTileFaceAssetBasename, type TileId } from '@paifu/tiles';
import { MahjongWebTileAssetPath } from './mahjong-web-tile-asset-path.js';

export function getMahjongWebTileFaceSvgPath(tileId: TileId): string {
  return `${MahjongWebTileAssetPath.TilesDirectory}/${getTileFaceAssetBasename(tileId)}.svg`;
}
