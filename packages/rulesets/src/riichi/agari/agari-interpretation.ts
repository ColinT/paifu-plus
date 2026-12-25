import type { TileId } from '@paifu/tiles';
import { AgariInterpretationKind } from './agari-interpretation-kind.js';
import type { AgariMeldGroup } from './agari-meld-group.js';
import { KOKUSHI_AGARI_TILE_IDS } from './agari-tile-sets.js';

type AgariInterpretationHandTiles = {
  /** Concealed tiles, ron call when absent from concealed, and open meld tiles. */
  readonly agariHandTileIds: readonly TileId[];
};

export type ThirteenOrphansAgariInterpretation = AgariInterpretationHandTiles & {
  readonly kind: AgariInterpretationKind.ThirteenOrphans;
  /** Tile type that completes the pair (may be the winning tile). */
  readonly pairTileId: TileId;
  readonly kokushiTileIds: typeof KOKUSHI_AGARI_TILE_IDS;
};

export type SevenPairsAgariInterpretation = AgariInterpretationHandTiles & {
  readonly kind: AgariInterpretationKind.SevenPairs;
  readonly pairTileIds: readonly TileId[];
};

export type StandardAgariInterpretation = AgariInterpretationHandTiles & {
  readonly kind: AgariInterpretationKind.Standard;
  readonly openMeldGroups: readonly AgariMeldGroup[];
  readonly pairTileId: TileId;
  readonly concealedMeldGroups: readonly AgariMeldGroup[];
};

export type AgariInterpretation =
  ThirteenOrphansAgariInterpretation | SevenPairsAgariInterpretation | StandardAgariInterpretation;
