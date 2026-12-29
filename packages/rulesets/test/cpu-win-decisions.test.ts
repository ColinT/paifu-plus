import { describe, expect, it } from 'vitest';
import { DiscardSource, GameActionKind, PlayerRiichiDeclaration } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { createKyokuPlayers, OriginalSeat, sortHand, type KyokuState } from '@paifu/riichi-core';
import { kyokuGameRuleset } from '../src/riichi/kyoku-ruleset.js';
import { buildTsumoReadyState } from './cpu-test-fixtures.js';
import {
  getLegalClaimWindowActions,
  openClaimWindowAfterDiscard,
} from '../src/riichi/claim-replay.js';
import { pickCpuTileGameAction } from '../src/riichi/cpu/pick-cpu-tile-game-action.js';
import { ladderYonmaTileset } from '../src/riichi/yonma-ladder-catalog.js';

describe('pickCpuTileGameAction wins', () => {
  it('chooses tsumo when legal', () => {
    const kyoku = buildTsumoReadyState();
    const legal = [
      { kind: GameActionKind.Tsumo as const },
      {
        kind: GameActionKind.Discard as const,
        tileId: TileId.Man2,
        source: DiscardSource.Tedashi,
      },
    ];
    const action = pickCpuTileGameAction(
      kyoku,
      OriginalSeat.East,
      legal,
      kyokuGameRuleset,
      ladderYonmaTileset().catalog,
    );
    expect(action.kind).toBe(GameActionKind.Tsumo);
  });

  it('chooses ron in the claim window when legal', () => {
    const catalog = ladderYonmaTileset().catalog;
    const waiting = sortHand(catalog, [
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
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.South ? waiting : [],
      melds: [],
      discards:
        originalSeat === OriginalSeat.East
          ? [{ tileId: TileId.HonorEast, isTsumogiri: false }]
          : [],
      lastDrawnTile: null,
      riichiDeclaration: PlayerRiichiDeclaration.None,
    }));
    let kyoku: KyokuState = {
      ...buildTsumoReadyState(),
      players,
    };
    kyoku = openClaimWindowAfterDiscard(kyoku, OriginalSeat.East, TileId.HonorEast);
    const legal = getLegalClaimWindowActions(kyoku, OriginalSeat.South, kyokuGameRuleset);
    expect(legal.some((action) => action.kind === GameActionKind.Ron)).toBe(true);
    const action = pickCpuTileGameAction(
      kyoku,
      OriginalSeat.South,
      legal,
      kyokuGameRuleset,
      catalog,
    );
    expect(action.kind).toBe(GameActionKind.Ron);
  });
});
