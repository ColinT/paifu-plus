import type { TileId } from '@paifu/tiles';
import { getAgariCanonicalTileId } from './agari/agari-canonical-tile-id.js';
import { KOKUSHI_AGARI_TILE_IDS } from './agari/agari-tile-sets.js';

export type DrawDiscardAgariScoringPolicy = {
  readonly kokushiMusouTileIds: readonly TileId[];
  readonly getAgariCanonicalTileId: (tileId: TileId) => TileId;
};

export const DRAW_DISCARD_DEMO_AGARI_SCORING_POLICY: DrawDiscardAgariScoringPolicy = {
  kokushiMusouTileIds: KOKUSHI_AGARI_TILE_IDS,
  getAgariCanonicalTileId,
};
