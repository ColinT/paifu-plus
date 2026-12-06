import { ladderRuleset } from '@paifu/rulesets';
import { Honor, honorIdentity, Suit, standardSuitedId } from '@paifu/riichi-core';
import type { TileCatalog } from '@paifu/riichi-core';
import type { TileId } from '@paifu/riichi-core';
import type { WinContext } from '@paifu/riichi-core';
import { Wind } from '@paifu/game-protocol';

export const ladder = ladderRuleset;
export const ladderCatalog: TileCatalog = ladder.tileset.catalog;

export function suitedId(suit: Suit, rank: number, red = false): TileId {
  return ladderCatalog.definition(standardSuitedId(suit, rank, red)).id;
}

export function honorTileId(honor: Honor): TileId {
  return ladderCatalog.definition(honorIdentity(honor)).id;
}

export function baseWinContext(overrides: Partial<WinContext> = {}): WinContext {
  return {
    tileCatalog: ladderCatalog,
    doraScheme: ladder.doraScheme,
    concealed: [],
    melds: [],
    winningTile: suitedId(Suit.Man, 1),
    isTsumo: false,
    seatWind: Wind.South,
    roundWind: Wind.East,
    doraIndicators: [],
    uraIndicators: [],
    rules: ladder.scoring,
    yakuScoring: ladder.yakuScoring,
    scoringShape: ladder.scoringShape,
    ...overrides,
  };
}

export function scoreWithLadder(ctx: WinContext) {
  return ladder.winScoring.scoreWin(ctx);
}
