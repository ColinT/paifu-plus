import { DoraScheme, ladderYonmaRiichiTileset, type RiichiRuleset } from '@paifu/riichi-core';
import { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import { fourPlayerEastRuleset } from '../game-modes/four-player-east.js';
import { RulesetId } from '../ruleset-id.js';
import { ladderYakuScoring } from '../ladder/ladder-yaku-scoring.js';
import { standardRiichiMeldRules } from '../riichi/standard-meld-rules.js';

const LADDER_TILESET = ladderYonmaRiichiTileset();

/** Built-in default riichi mahjong rules (four-player East). */
export const ladderRuleset: RiichiRuleset = fourPlayerEastRuleset(RulesetId.Ladder, {
  tileset: LADDER_TILESET,
  doraScheme: DoraScheme.FourPlayerStandard,
  startingScore: 25000,
  exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
  scoring: {
    aka: 1,
    kuitan: true,
    kiriageMangan: true,
    doubleWindPairFu: true,
  },
  yakuScoring: ladderYakuScoring,
  meldRules: standardRiichiMeldRules,
});

export const ladderPresetDisplayName = 'Default riichi (ladder)';
