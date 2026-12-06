import type { AgariHandView } from '@paifu/riichi-core';
import type { ScoringTile } from '@paifu/riichi-core';
import type { TileCatalog } from '@paifu/riichi-core';
import type { TileId } from '@paifu/riichi-core';
import { doraScoringTileFromIndicator } from '../riichi/dora-scheme.js';
import { ladderScoringOptions } from './ladder-scoring-options.js';

function akaCount(catalog: TileCatalog, tiles: readonly TileId[]): number {
  if (!ladderScoringOptions.countAkaDora) return 0;
  return tiles.filter((tileId) => catalog.countsAsAkaDora(tileId)).length;
}

function indicatorDoraHan(
  catalog: TileCatalog,
  indicators: readonly TileId[],
  handScoringTiles: readonly ScoringTile[],
): number {
  const scheme = ladderScoringOptions.doraScheme;
  let han = 0;
  for (const indicator of indicators) {
    const doraTile = doraScoringTileFromIndicator(catalog, indicator, scheme);
    han += handScoringTiles.filter((tile) => tile === doraTile).length;
  }
  return han;
}

/** Bonus han from omote/ura dora indicators and aka dora (ladder preset). */
export function ladderDoraBonusHan(
  hand: AgariHandView,
  concealedTiles: readonly TileId[],
  meldTiles: readonly TileId[],
  handScoringTiles: readonly ScoringTile[],
): number {
  const catalog = hand.tileCatalog;
  const kyoku = hand.kyoku;
  let han =
    indicatorDoraHan(catalog, kyoku.doraIndicators, handScoringTiles) +
    akaCount(catalog, concealedTiles) +
    akaCount(catalog, meldTiles);
  if (hand.riichi) {
    han += indicatorDoraHan(catalog, kyoku.uraIndicators, handScoringTiles);
  }
  return han;
}
