import { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import { RulesetId } from '../ruleset-id.js';
import { drawDiscardMatchEngine } from './draw-discard-match-engine.js';
import { ladderYonmaDrawDiscardTileset } from './yonma-ladder-catalog.js';

/** One-kyoku draw/discard only; no claims, wins, or payments. */
export const drawDiscardDemoRuleset: MatchRuleset = {
  id: RulesetId.DrawDiscardDemo,
  tileset: ladderYonmaDrawDiscardTileset(),
  seatCount: 4,
  normalHandSize: 14,
  diceCount: 2,
  startingScore: 25_000,
  exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
  matchEngine: drawDiscardMatchEngine,
};

export const drawDiscardDemoDisplayName = 'Draw/discard demo (one kyoku)';
