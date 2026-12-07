import { SetKind } from '../set-kind.js';
import type { AgariHandView, FullSet } from '../types.js';
import { WaitType } from '../wait-type.js';
import type { ScoringShapePolicy } from '../../scoring-shape-policy.js';
import type { TileId } from '../../tile-definition.js';
import { ScoringTile, scoringTileFor } from '../scoring-tile.js';
import { expandedScoringTiles } from './hand-view.js';
import type { ParsedHand } from './parsed-hand.js';

export interface YakuCheckContext {
  readonly parsed: ParsedHand;
  readonly hand: AgariHandView;
  readonly shape: ScoringShapePolicy;
  readonly menzen: boolean;
  readonly tiles: readonly ScoringTile[];
  readonly sequences: readonly FullSet[];
  readonly triplets: readonly FullSet[];
  readonly open: boolean;
}

export function buildYakuCheckContext(
  parsed: ParsedHand,
  hand: AgariHandView,
  menzen: boolean,
  shape: ScoringShapePolicy,
): YakuCheckContext {
  const sequences = parsed.sets.filter((set) => set.kind === SetKind.Sequence);
  const triplets = parsed.sets.filter((set) => set.kind !== SetKind.Sequence);
  return {
    parsed,
    hand,
    shape,
    menzen,
    tiles: expandedScoringTiles(parsed, shape),
    sequences,
    triplets,
    open: hand.melds.length > 0,
  };
}

export function buildTilesOnlyYakuContext(
  hand: AgariHandView,
  menzen: boolean,
  scoringTiles: readonly ScoringTile[],
  shape: ScoringShapePolicy,
): YakuCheckContext {
  const parsed: ParsedHand = {
    sets: [],
    pair: scoringTiles[0] ?? ScoringTile.M1,
    waitType: WaitType.Tanki,
    winningTile: scoringTileFor(hand.tileCatalog, hand.winningTile),
  };
  return {
    parsed,
    hand,
    shape,
    menzen,
    tiles: [...scoringTiles],
    sequences: [],
    triplets: [],
    open: hand.melds.length > 0,
  };
}

export function concealedScoringTiles(
  catalog: import('../../tile-catalog.js').TileCatalog,
  concealed: readonly TileId[],
  winningTile: TileId,
): ScoringTile[] {
  return [...concealed, winningTile].map((tileId) => scoringTileFor(catalog, tileId));
}
