import { describe, expect, it } from 'vitest';
import { GameActionKind, DiscardSource } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { OriginalSeat, sortHand } from '@paifu/riichi-core';
import { kyokuGameRuleset } from '../src/riichi/kyoku-ruleset.js';
import { getShantenFromAgariCounts } from '../src/riichi/cpu/get-shanten-from-agari-counts.js';
import { getAgariTileCountsForHandTileIds } from '../src/riichi/agari/agari-tile-counts.js';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from '../src/riichi/agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { pickCpuTileGameAction } from '../src/riichi/cpu/pick-cpu-tile-game-action.js';
import { buildTsumoReadyState } from './cpu-test-fixtures.js';
import { ladderYonmaTileset } from '../src/riichi/yonma-ladder-catalog.js';

describe('getShantenFromAgariCounts', () => {
  it('reports tenpai as shanten zero', () => {
    const ruleset = kyokuGameRuleset;
    const isChiitoitsu = isChiitoitsuAgariEnabledForChiitoitsuMode(ruleset.chiitoitsuMode);
    const catalog = ladderYonmaTileset().catalog;
    const closedTenpai = sortHand(catalog, [
      TileId.Man2,
      TileId.Man2,
      TileId.Man2,
      TileId.Man5,
      TileId.Man5,
      TileId.Man5,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Sou7,
      TileId.Sou7,
      TileId.Sou7,
      TileId.HonorEast,
    ]);
    const counts = getAgariTileCountsForHandTileIds(closedTenpai, ruleset);
    expect(getShantenFromAgariCounts(counts, 0, isChiitoitsu, ruleset)).toBe(0);
  });
});

describe('pickCpuTileGameAction efficiency', () => {
  it('discards a tile from a tsumo-ready hand when tsumo is not listed', () => {
    const kyoku = buildTsumoReadyState();
    const legal = kyoku.players[OriginalSeat.East].concealedTileIds.map((tileId) => ({
      kind: GameActionKind.Discard as const,
      tileId,
      source: DiscardSource.Tedashi as const,
    }));
    const action = pickCpuTileGameAction(
      kyoku,
      OriginalSeat.East,
      legal,
      kyokuGameRuleset,
      ladderYonmaTileset().catalog,
    );
    expect(action.kind).toBe(GameActionKind.Discard);
  });
});
