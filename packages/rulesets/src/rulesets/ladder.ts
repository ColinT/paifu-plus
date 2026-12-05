import { tile, type RiichiRuleset } from '@paifu/riichi-core';
import { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import { fourPlayerEastRuleset } from '../game-modes/four-player-east.js';
import { RulesetId } from '../ruleset-id.js';
import { ladderYakuScoring } from '../ladder/ladder-yaku-scoring.js';

/** Built-in default riichi mahjong rules (four-player East). Player-owned presets reuse the same option shape later. */
export const ladderRuleset: RiichiRuleset = fourPlayerEastRuleset(RulesetId.Ladder, {
  startingScore: 25000,
  redFiveTiles: [tile('m', 5, true), tile('p', 5, true), tile('s', 5, true)],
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
