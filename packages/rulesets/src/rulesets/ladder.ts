import { ladderYonmaRiichiTileset, type RiichiRuleset } from '@paifu/riichi-core';
import { ladderMatchEngine } from '../ladder/match/ladder-match-engine.js';
import { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import { fourPlayerEastRuleset } from '../game-modes/four-player-east.js';
import { RulesetId } from '../ruleset-id.js';
import { ladderWinScoring } from '../ladder/ladder-win-scoring.js';
import { ladderYakuScoring } from '../ladder/ladder-yaku-scoring.js';
import { standardRiichiMeldRules } from '../riichi/standard-meld-rules.js';
import { standardRiichiScoringShape } from '../riichi/standard-riichi-scoring-shape.js';
import { standardMatchPayments } from '../riichi/standard-match-payments.js';
import { ladderFuScoring } from '../ladder/ladder-fu-scoring.js';

const LADDER_TILESET = ladderYonmaRiichiTileset();

/** Built-in default riichi mahjong rules (four-player East). */
export const ladderRuleset: RiichiRuleset = fourPlayerEastRuleset(RulesetId.Ladder, {
  tileset: LADDER_TILESET,
  startingScore: 25000,
  exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
  yakuScoring: ladderYakuScoring,
  fuScoring: ladderFuScoring,
  meldRules: standardRiichiMeldRules,
  scoringShape: standardRiichiScoringShape,
  winScoring: ladderWinScoring,
  matchPayments: standardMatchPayments,
  matchEngine: ladderMatchEngine,
});

export const ladderPresetDisplayName = 'Default riichi (ladder)';
