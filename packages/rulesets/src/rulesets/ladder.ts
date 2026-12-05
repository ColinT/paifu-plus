import {
  DoraScheme,
  TileCatalog,
  standardRiichiTileDefinitions,
  standardSuitedId,
  type RiichiRuleset,
} from '@paifu/riichi-core';
import { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import { fourPlayerEastRuleset } from '../game-modes/four-player-east.js';
import { RulesetId } from '../ruleset-id.js';
import { ladderYakuScoring } from '../ladder/ladder-yaku-scoring.js';

const LADDER_RED_FIVE_IDS = [
  standardSuitedId('m', 5, true),
  standardSuitedId('p', 5, true),
  standardSuitedId('s', 5, true),
] as const;

const ladderTileCatalog = new TileCatalog(standardRiichiTileDefinitions(LADDER_RED_FIVE_IDS));

/** Built-in default riichi mahjong rules (four-player East). */
export const ladderRuleset: RiichiRuleset = fourPlayerEastRuleset(RulesetId.Ladder, {
  tileCatalog: ladderTileCatalog,
  redFiveTileIds: LADDER_RED_FIVE_IDS,
  doraScheme: DoraScheme.FourPlayerStandard,
  startingScore: 25000,
  exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
  scoring: {
    aka: 1,
    kuitan: false,
    kiriageMangan: true,
    doubleWindPairFu: true,
  },
  yakuScoring: ladderYakuScoring,
});

export const ladderPresetDisplayName = 'Default riichi (ladder)';
