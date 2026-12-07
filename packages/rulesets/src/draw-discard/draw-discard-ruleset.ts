import { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import { ladderYonmaRiichiTileset, type MatchRuleset } from '@paifu/riichi-core';
import { RulesetId } from '../ruleset-id.js';
import { drawDiscardMatchEngine } from './draw-discard-match-engine.js';

/** One-kyoku draw/discard only; no claims, wins, or payments. */
export const drawDiscardDemoRuleset: MatchRuleset = {
  id: RulesetId.DrawDiscardDemo,
  tileset: ladderYonmaRiichiTileset(),
  seatCount: 4,
  startingScore: 25_000,
  exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
  matchEngine: drawDiscardMatchEngine,
};

export const drawDiscardDemoDisplayName = 'Draw/discard demo (one kyoku)';
