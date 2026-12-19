import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { OriginalSeat, sortHand } from '@paifu/riichi-core';
import { AgariInterpretationKind } from '../src/draw-discard/agari/agari-interpretation-kind.js';
import { createAgariYakuContext } from '../src/draw-discard/agari/agari-yaku-context.js';
import { getAgariInterpretations } from '../src/draw-discard/agari/get-agari-interpretations.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';

function playerWithConcealed(concealedTileIds: readonly TileId[]) {
  return {
    originalSeat: OriginalSeat.East,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealedTileIds: [...concealedTileIds],
    melds: [],
    discards: [],
    lastDrawnTile: null,
    isRiichi: false,
    isOpenRiichi: false,
    isRiichiDeclaredThisTurn: false,
    isIppatsu: false,
    isMenzen: true,
  };
}

function contextForTsumoAgari(concealed: readonly TileId[]) {
  return createAgariYakuContext(playerWithConcealed(concealed), {
    isTsumo: true,
    winningTileId: concealed[concealed.length - 1]!,
  });
}

describe('getAgariInterpretations', () => {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;

  it('includes kokushi for a thirteen-orphan hand', () => {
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
    const interpretations = getAgariInterpretations(
      drawDiscardDemoRuleset,
      contextForTsumoAgari(concealed),
    );
    expect(
      interpretations.some((entry) => entry.kind === AgariInterpretationKind.ThirteenOrphans),
    ).toBe(true);
  });

  it('includes seven pairs for chiitoitsu', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man2,
      TileId.Man3,
      TileId.Man3,
      TileId.Man4,
      TileId.Man4,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Sou7,
      TileId.Sou7,
      TileId.Sou8,
      TileId.Sou8,
      TileId.HonorEast,
      TileId.HonorEast,
    ]);
    const interpretations = getAgariInterpretations(
      drawDiscardDemoRuleset,
      contextForTsumoAgari(concealed),
    );
    expect(interpretations.some((entry) => entry.kind === AgariInterpretationKind.SevenPairs)).toBe(
      true,
    );
  });

  it('enumerates multiple standard decompositions when shapes differ', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man2,
      TileId.Man3,
      TileId.Man3,
      TileId.Man4,
      TileId.Man4,
      TileId.Man5,
      TileId.Man5,
      TileId.Pin6,
      TileId.Pin6,
      TileId.Pin6,
      TileId.Sou7,
      TileId.Sou7,
      TileId.Sou7,
    ]);
    const interpretations = getAgariInterpretations(
      drawDiscardDemoRuleset,
      contextForTsumoAgari(concealed),
    );
    const standard = interpretations.filter(
      (entry) => entry.kind === AgariInterpretationKind.Standard,
    );
    expect(standard.length).toBeGreaterThan(1);
  });
});
