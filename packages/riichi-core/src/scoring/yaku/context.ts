import { SetKind } from '../set-kind.js';
import type { FullSet, WinContext } from '../types.js';
import { WaitType } from '../wait-type.js';
import type { TileCatalog } from '../../tile-catalog.js';
import type { TileId } from '../../tile-definition.js';
import { ScoringTile, scoringTileFor } from '../scoring-tile.js';
import type { ScoringShapePolicy } from '../../scoring-shape-policy.js';
import { expandedScoringTiles } from './hand-view.js';
import type { ParsedHand } from './parsed-hand.js';

export interface YakuCheckContext {
  readonly parsed: ParsedHand;
  readonly win: WinContext;
  readonly shape: ScoringShapePolicy;
  readonly menzen: boolean;
  readonly tiles: readonly ScoringTile[];
  readonly sequences: readonly FullSet[];
  readonly triplets: readonly FullSet[];
  readonly open: boolean;
}

export function buildYakuCheckContext(
  parsed: ParsedHand,
  win: WinContext,
  menzen: boolean,
): YakuCheckContext {
  const sequences = parsed.sets.filter((set) => set.kind === SetKind.Sequence);
  const triplets = parsed.sets.filter((set) => set.kind !== SetKind.Sequence);
  const shape = win.scoringShape;
  return {
    parsed,
    win,
    shape,
    menzen,
    tiles: expandedScoringTiles(parsed, shape),
    sequences,
    triplets,
    open: win.melds.length > 0,
  };
}

export function buildTilesOnlyYakuContext(
  win: WinContext,
  menzen: boolean,
  scoringTiles: readonly ScoringTile[],
): YakuCheckContext {
  const parsed: ParsedHand = {
    sets: [],
    pair: scoringTiles[0] ?? ScoringTile.M1,
    waitType: WaitType.Tanki,
    winningTile: scoringTileFor(win.tileCatalog, win.winningTile),
  };
  return {
    parsed,
    win,
    shape: win.scoringShape,
    menzen,
    tiles: [...scoringTiles],
    sequences: [],
    triplets: [],
    open: win.melds.length > 0,
  };
}

export function concealedScoringTiles(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  winningTile: TileId,
): ScoringTile[] {
  return [...concealed, winningTile].map((tileId) => scoringTileFor(catalog, tileId));
}
