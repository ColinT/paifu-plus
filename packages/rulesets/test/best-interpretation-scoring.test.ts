import { describe, expect, it } from 'vitest';
import { Yaku, PlayerRiichiDeclaration } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createKyokuPlayers,
  createWall,
  OriginalSeat,
  sortHand,
  type KyokuState,
} from '@paifu/riichi-core';
import { KyokuTurnPhase } from '@paifu/game-protocol';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { getBestWinningAgariOutcome } from '../src/draw-discard/scoring/get-best-winning-agari-outcome.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';

function baseKyoku(players: KyokuState['players']): KyokuState {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;
  return {
    tileCatalog: catalog,
    chiitoitsuMode: drawDiscardDemoRuleset.chiitoitsuMode,
    round: 0,
    honba: 0,
    riichiSticks: 0,
    dealerOriginalSeat: OriginalSeat.East,
    diceRoll: [1, 1],
    players,
    wall: createWall([TileId.Man1], {
      brokenOriginalSeat: OriginalSeat.East,
      stackIndexFromPlayerRight: 0,
    }),
    deadWallTileIds: [],
    rulesetSpecialWallSlots: {},
    doraIndicatorTileIds: [],
    uraIndicatorTileIds: [],
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: OriginalSeat.East,
    latestDiscardOrCall: null,
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
    riichiDeclaredThisTurnOriginalSeat: null,
    ippatsuEligibleOriginalSeat: null,
  };
}

describe('getBestWinningAgariOutcome', () => {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;

  it('prefers standard ryanpeikou over seven pairs on points', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Pin2,
      TileId.Pin3,
      TileId.Pin4,
      TileId.Pin2,
      TileId.Pin3,
      TileId.Pin4,
      TileId.Sou7,
      TileId.Sou7,
    ]);
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.East ? concealed : [],
      melds: [],
      discards: [],
      lastDrawnTile: originalSeat === OriginalSeat.East ? TileId.Sou7 : null,
      riichiDeclaration: PlayerRiichiDeclaration.None,
    }));
    const outcome = getBestWinningAgariOutcome(
      drawDiscardDemoRuleset,
      baseKyoku(players),
      OriginalSeat.East,
      { isTsumo: true, winningTileId: TileId.Sou7 },
      null,
    );
    expect(outcome.yaku.some((line) => line.yaku === Yaku.Ryanpeikou)).toBe(true);
    expect(outcome.yaku.some((line) => line.yaku === Yaku.SevenPairs)).toBe(false);
    expect(outcome.han).toBeGreaterThanOrEqual(4);
  });

  it('scores kokushi as yakuman-class limit hand', () => {
    const concealed = sortHand(catalog, [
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
      TileId.HonorChun,
    ]);
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.East ? concealed : [],
      melds: [],
      discards: [],
      lastDrawnTile: originalSeat === OriginalSeat.East ? TileId.HonorChun : null,
      riichiDeclaration: PlayerRiichiDeclaration.None,
    }));
    const outcome = getBestWinningAgariOutcome(
      drawDiscardDemoRuleset,
      baseKyoku(players),
      OriginalSeat.East,
      { isTsumo: true, winningTileId: TileId.HonorChun },
      null,
    );
    expect(outcome.yaku.some((line) => line.yaku === Yaku.ThirteenOrphans)).toBe(true);
    expect(
      outcome.yaku.every((line) => line.yaku === Yaku.ThirteenOrphans || line.yaku === Yaku.Dora),
    ).toBe(true);
    expect(outcome.scoreText.startsWith('Yakuman')).toBe(true);
  });

  it('scores only yakuman yaku lines when kokushi also qualifies for situational han', () => {
    const concealed = sortHand(catalog, [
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
      TileId.HonorChun,
    ]);
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.East ? concealed : [],
      melds: [],
      discards: [],
      lastDrawnTile: originalSeat === OriginalSeat.East ? TileId.HonorChun : null,
      riichiDeclaration:
        originalSeat === OriginalSeat.East
          ? PlayerRiichiDeclaration.Riichi
          : PlayerRiichiDeclaration.None,
    }));
    const kyoku = baseKyoku(players);
    kyoku.ippatsuEligibleOriginalSeat = OriginalSeat.East;
    const outcome = getBestWinningAgariOutcome(
      drawDiscardDemoRuleset,
      kyoku,
      OriginalSeat.East,
      { isTsumo: true, winningTileId: TileId.HonorChun },
      null,
    );
    expect(outcome.yaku.some((line) => line.yaku === Yaku.ThirteenOrphans)).toBe(true);
    expect(outcome.yaku.some((line) => line.yaku === Yaku.Riichi)).toBe(false);
    expect(outcome.yaku.some((line) => line.yaku === Yaku.Ippatsu)).toBe(false);
    expect(outcome.yaku.some((line) => line.yaku === Yaku.ClosedTsumo)).toBe(false);
  });

  it('counts ura dora han when the winner is in riichi', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Pin6,
      TileId.Pin7,
      TileId.Pin8,
      TileId.Sou2,
      TileId.Sou3,
      TileId.Sou4,
      TileId.Pin5,
      TileId.Pin5,
    ]);
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.East ? concealed : [],
      melds: [],
      discards: [],
      lastDrawnTile: originalSeat === OriginalSeat.East ? TileId.Pin5 : null,
      riichiDeclaration:
        originalSeat === OriginalSeat.East
          ? PlayerRiichiDeclaration.Riichi
          : PlayerRiichiDeclaration.None,
    }));
    const kyoku = baseKyoku(players);
    kyoku.uraIndicatorTileIds = [TileId.Pin4];
    const outcome = getBestWinningAgariOutcome(
      drawDiscardDemoRuleset,
      kyoku,
      OriginalSeat.East,
      { isTsumo: true, winningTileId: TileId.Pin5 },
      null,
    );
    const doraLine = outcome.yaku.find((line) => line.yaku === Yaku.Dora);
    expect(doraLine?.han).toBeGreaterThanOrEqual(2);
  });

  it('counts aka dora han for each red five in the winning hand', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Pin6,
      TileId.Pin7,
      TileId.Pin8,
      TileId.Sou2,
      TileId.Sou3,
      TileId.Sou4,
      TileId.Pin5,
      TileId.Pin5Red,
    ]);
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.East ? concealed : [],
      melds: [],
      discards: [],
      lastDrawnTile: originalSeat === OriginalSeat.East ? TileId.Pin5Red : null,
      riichiDeclaration: PlayerRiichiDeclaration.None,
    }));
    const outcome = getBestWinningAgariOutcome(
      drawDiscardDemoRuleset,
      baseKyoku(players),
      OriginalSeat.East,
      { isTsumo: true, winningTileId: TileId.Pin5Red },
      null,
    );
    const doraLine = outcome.yaku.find((line) => line.yaku === Yaku.Dora);
    expect(doraLine?.han).toBe(1);
  });
});
