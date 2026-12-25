import type { MatchRuleset } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';

export const AGARI_HONOR_TILE_IDS: ReadonlySet<TileId> = new Set([
  TileId.HonorEast,
  TileId.HonorSouth,
  TileId.HonorWest,
  TileId.HonorNorth,
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
]);

export const AGARI_TERMINAL_TILE_IDS: ReadonlySet<TileId> = new Set([
  TileId.Man1,
  TileId.Man9,
  TileId.Pin1,
  TileId.Pin9,
  TileId.Sou1,
  TileId.Sou9,
]);

/** Thirteen orphan types (one of each terminal and honor). */
export const KOKUSHI_AGARI_TILE_IDS: readonly TileId[] = [
  TileId.Man1,
  TileId.Man9,
  TileId.Pin1,
  TileId.Pin9,
  TileId.Sou1,
  TileId.Sou9,
  TileId.HonorEast,
  TileId.HonorSouth,
  TileId.HonorWest,
  TileId.HonorNorth,
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
];

export function isTerminalOrHonorAgariTile(tileId: TileId, ruleset: MatchRuleset): boolean {
  const canonical = ruleset.getAgariCanonicalTileId(tileId);
  return AGARI_TERMINAL_TILE_IDS.has(canonical) || AGARI_HONOR_TILE_IDS.has(canonical);
}

export function isHonorAgariTile(tileId: TileId, ruleset: MatchRuleset): boolean {
  return AGARI_HONOR_TILE_IDS.has(ruleset.getAgariCanonicalTileId(tileId));
}

export function isTerminalAgariTile(tileId: TileId, ruleset: MatchRuleset): boolean {
  return AGARI_TERMINAL_TILE_IDS.has(ruleset.getAgariCanonicalTileId(tileId));
}

/** 緑一色 — sou 2/3/4/6/8 and hatsu only. */
export const AGARI_GREEN_TILE_IDS: ReadonlySet<TileId> = new Set([
  TileId.Sou2,
  TileId.Sou3,
  TileId.Sou4,
  TileId.Sou6,
  TileId.Sou8,
  TileId.HonorHatsu,
]);

export function isGreenAgariTile(tileId: TileId, ruleset: MatchRuleset): boolean {
  return AGARI_GREEN_TILE_IDS.has(ruleset.getAgariCanonicalTileId(tileId));
}

export function isSimpleAgariTile(tileId: TileId, ruleset: MatchRuleset): boolean {
  return !isTerminalOrHonorAgariTile(tileId, ruleset);
}
