import { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import { ladderYonmaRiichiTileset, type RiichiRuleset } from '@paifu/riichi-core';
import { standardMatchPayments } from '../riichi/standard-match-payments.js';
import { standardRiichiMeldRules } from '../riichi/standard-meld-rules.js';
import { standardRiichiScoringShape } from '../riichi/standard-riichi-scoring-shape.js';
import { RulesetId } from '../ruleset-id.js';
import { drawDiscardMatchEngine } from './draw-discard-match-engine.js';
import { noopFuScoring, noopWinScoring, noopYakuScoring } from './noop-policies.js';

/** One-kyoku draw/discard only; no claims, wins, or payments. */
export const drawDiscardDemoRuleset: RiichiRuleset = {
  id: RulesetId.DrawDiscardDemo,
  tileset: ladderYonmaRiichiTileset(),
  seatCount: 4,
  startingScore: 25_000,
  exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
  yakuScoring: noopYakuScoring,
  fuScoring: noopFuScoring,
  winScoring: noopWinScoring,
  meldRules: standardRiichiMeldRules,
  scoringShape: standardRiichiScoringShape,
  matchPayments: standardMatchPayments,
  matchEngine: drawDiscardMatchEngine,
};

export const drawDiscardDemoDisplayName = 'Draw/discard demo (one kyoku)';
