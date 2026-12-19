import { describe, expect, it } from 'vitest';
import { Yaku } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { createKyokuPlayers, OriginalSeat, sortHand } from '@paifu/riichi-core';
import { isChuurenPoutouForAgariHandTileIds } from '../src/draw-discard/agari/is-chuuren-poutou-for-agari-hand-tile-ids.js';
import { getAgariInterpretations } from '../src/draw-discard/agari/get-agari-interpretations.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';
import { createAgariYakuContext } from '../src/draw-discard/yaku/agari-yaku-context.js';
import { getYakuLinesForHighestHanAgariInterpretation } from '../src/draw-discard/yaku/get-yaku-lines-for-best-agari-interpretation.js';

function yakuForEastConcealed(
  concealedTileIds: readonly TileId[],
  winCompletion: { readonly isTsumo: boolean; readonly winningTileId: TileId },
) {
  const players = createKyokuPlayers((originalSeat) => ({
    originalSeat,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealedTileIds: originalSeat === OriginalSeat.East ? [...concealedTileIds] : [],
    melds: [],
    discards: [],
    lastDrawnTile: null,
    isRiichi: false,
    isOpenRiichi: false,
    isRiichiDeclaredThisTurn: false,
    isIppatsu: false,
    isMenzen: true,
  }));
  const context = createAgariYakuContext(players[OriginalSeat.East], winCompletion);
  const interpretations = getAgariInterpretations(drawDiscardDemoRuleset, context);
  return getYakuLinesForHighestHanAgariInterpretation(
    drawDiscardDemoRuleset,
    context,
    interpretations,
  );
}

describe('isChuurenPoutouForAgariHandTileIds', () => {
  it('accepts a closed man nine-gates hand', () => {
    const hand = [
      TileId.Man1,
      TileId.Man1,
      TileId.Man1,
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man5,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Man9,
      TileId.Man9,
      TileId.Man9,
      TileId.Man5,
    ];
    expect(isChuurenPoutouForAgariHandTileIds(hand)).toBe(true);
  });
});

describe('yakuman yaku checkers', () => {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;

  it('detects daisangen', () => {
    const concealed = sortHand(catalog, [
      TileId.HonorHaku,
      TileId.HonorHaku,
      TileId.HonorHaku,
      TileId.HonorHatsu,
      TileId.HonorHatsu,
      TileId.HonorHatsu,
      TileId.HonorChun,
      TileId.HonorChun,
      TileId.HonorChun,
      TileId.Man3,
      TileId.Man3,
      TileId.Man3,
      TileId.Man2,
      TileId.Man2,
    ]);
    const lines = yakuForEastConcealed(concealed, {
      isTsumo: true,
      winningTileId: TileId.Man2,
    });
    expect(lines.some((line) => line.yaku === Yaku.BigThreeDragons)).toBe(true);
    expect(lines.some((line) => line.yaku === Yaku.LittleThreeDragons)).toBe(false);
  });

  it('detects chuuren poutou and drops chinitsu from lines', () => {
    const concealed = sortHand(catalog, [
      TileId.Man1,
      TileId.Man1,
      TileId.Man1,
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man5,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Man9,
      TileId.Man9,
      TileId.Man9,
      TileId.Man5,
    ]);
    const lines = yakuForEastConcealed(concealed, {
      isTsumo: true,
      winningTileId: TileId.Man5,
    });
    expect(lines.some((line) => line.yaku === Yaku.NineGates)).toBe(true);
    expect(lines.some((line) => line.yaku === Yaku.FullFlush)).toBe(false);
  });

  it('detects suuankou on four concealed triplets', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man2,
      TileId.Man2,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Sou4,
      TileId.Sou4,
      TileId.Sou4,
      TileId.Sou7,
      TileId.Sou7,
      TileId.Sou7,
      TileId.HonorHaku,
      TileId.HonorHaku,
    ]);
    const lines = yakuForEastConcealed(concealed, {
      isTsumo: true,
      winningTileId: TileId.HonorHaku,
    });
    expect(lines.some((line) => line.yaku === Yaku.FourConcealedTriplets)).toBe(true);
  });

  it('detects tsuuiisou', () => {
    const concealed = sortHand(catalog, [
      TileId.HonorEast,
      TileId.HonorEast,
      TileId.HonorEast,
      TileId.HonorSouth,
      TileId.HonorSouth,
      TileId.HonorSouth,
      TileId.HonorWest,
      TileId.HonorWest,
      TileId.HonorWest,
      TileId.HonorNorth,
      TileId.HonorNorth,
      TileId.HonorNorth,
      TileId.HonorHaku,
      TileId.HonorHaku,
    ]);
    const lines = yakuForEastConcealed(concealed, {
      isTsumo: true,
      winningTileId: TileId.HonorHaku,
    });
    expect(lines.some((line) => line.yaku === Yaku.AllHonors)).toBe(true);
  });
});
