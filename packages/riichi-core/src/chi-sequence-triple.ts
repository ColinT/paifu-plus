import type { TileId } from '@paifu/tiles';

/** One legal chi sequence as three canonical tile ids (low → high rank). */
export type ChiSequenceTriple = readonly [TileId, TileId, TileId];
