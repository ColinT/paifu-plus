import { describe, expect, it } from 'vitest';
import { Yaku } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createKyokuPlayers,
  createWall,
  defaultChiitoitsuMode,
  OriginalSeat,
  sortHand,
  type KyokuState,
} from '@paifu/riichi-core';
import { KyokuTurnPhase } from '@paifu/game-protocol';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { selectBestWinningAgariOutcome } from '../src/draw-discard/scoring/select-best-winning-agari-outcome.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';

function baseKyoku(players: KyokuState['players']): KyokuState {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;
  return {
    tileCatalog: catalog,
    chiitoitsuMode: defaultChiitoitsuMode(),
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
  };
}

describe('selectBestWinningAgariOutcome', () => {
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
      isRiichi: false,
      isOpenRiichi: false,
      isRiichiDeclaredThisTurn: false,
      isIppatsu: false,
      isMenzen: true,
    }));
    const outcome = selectBestWinningAgariOutcome(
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
      isRiichi: false,
      isOpenRiichi: false,
      isRiichiDeclaredThisTurn: false,
      isIppatsu: false,
      isMenzen: true,
    }));
    const outcome = selectBestWinningAgariOutcome(
      drawDiscardDemoRuleset,
      baseKyoku(players),
      OriginalSeat.East,
      { isTsumo: true, winningTileId: TileId.HonorChun },
      null,
    );
    expect(outcome.yaku.some((line) => line.yaku === Yaku.ThirteenOrphans)).toBe(true);
    expect(outcome.scoreText.startsWith('役満')).toBe(true);
  });
});
