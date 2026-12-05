import { SetKind } from '../set-kind.js';
import type { FullSet, WinContext } from '../types.js';
import { WaitType } from '../wait-type.js';
import { toIndex } from '../hand.js';
import type { TileCatalog } from '../../tile-catalog.js';
import type { TileId } from '../../tile-definition.js';
import { expandedTiles } from './hand-view.js';
import type { ParsedHand } from './parsed-hand.js';

export interface YakuCheckContext {
  readonly parsed: ParsedHand;
  readonly win: WinContext;
  readonly menzen: boolean;
  readonly tiles: readonly number[];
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
  return {
    parsed,
    win,
    menzen,
    tiles: expandedTiles(parsed),
    sequences,
    triplets,
    open: win.melds.length > 0,
  };
}

/** Chiitoitsu / kokushi paths: yaku checkers that only need the 34-index tile list. */
export function buildTilesOnlyYakuContext(
  win: WinContext,
  menzen: boolean,
  tileIndexes: readonly number[],
): YakuCheckContext {
  const catalog = win.tileCatalog;
  const parsed: ParsedHand = {
    sets: [],
    pair: tileIndexes[0] ?? 0,
    waitType: WaitType.Tanki,
    winningTile: toIndex(catalog, win.winningTile),
  };
  return {
    parsed,
    win,
    menzen,
    tiles: [...tileIndexes],
    sequences: [],
    triplets: [],
    open: win.melds.length > 0,
  };
}

export function concealedTileIndexes(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  winningTile: TileId,
): number[] {
  return [...concealed, winningTile].map((tileId) => toIndex(catalog, tileId));
}
